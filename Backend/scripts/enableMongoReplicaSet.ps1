$ErrorActionPreference = 'Stop'

function Test-Administrator {
  $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
  $principal = [Security.Principal.WindowsPrincipal]::new($identity)
  return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

if (-not (Test-Administrator)) {
  Write-Host 'Opening an Administrator PowerShell window. Approve the Windows prompt to configure the local MongoDB service.' -ForegroundColor Yellow
  $arguments = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-NoExit', '-File', "`"$PSCommandPath`"")
  Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList $arguments
  exit 0
}

$service = Get-CimInstance Win32_Service -Filter "Name='MongoDB'" -ErrorAction SilentlyContinue
if (-not $service) { throw 'The Windows service named MongoDB was not found.' }

$configMatch = [regex]::Match($service.PathName, '(?i)--config(?:\s+|=)(?:"([^"]+)"|(\S+))')
if (-not $configMatch.Success) { throw 'Could not locate the MongoDB configuration path from the MongoDB Windows service.' }
$configPath = if ($configMatch.Groups[1].Success) { $configMatch.Groups[1].Value } else { $configMatch.Groups[2].Value }
if (-not (Test-Path -LiteralPath $configPath)) { throw "MongoDB configuration file was not found: $configPath" }

$config = Get-Content -LiteralPath $configPath -Raw
$setMatch = [regex]::Match($config, '(?m)^\s*replSetName\s*:\s*([^\s#]+)')
if ($setMatch.Success -and $setMatch.Groups[1].Value -ne 'rs0') {
  throw "MongoDB already uses replica-set name '$($setMatch.Groups[1].Value)'. This script will not replace it."
}
if (-not $setMatch.Success) {
  $replicationLine = [regex]::Match($config, '(?m)^replication\s*:\s*(?:#.*)?$')
  if ($replicationLine.Success) {
    $config = [regex]::Replace($config, '(?m)^replication\s*:\s*(?:#.*)?$', "replication:`r`n  replSetName: rs0", 1)
  } else {
    $config = $config.TrimEnd() + "`r`n`r`nreplication:`r`n  replSetName: rs0`r`n"
  }
  $backupPath = "$configPath.codex-backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
  Copy-Item -LiteralPath $configPath -Destination $backupPath
  Set-Content -LiteralPath $configPath -Value $config -Encoding utf8
  Write-Host "MongoDB config backup: $backupPath"
} else {
  Write-Host 'MongoDB is already configured for replica set rs0.'
}

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$envPath = Join-Path $projectRoot 'Backend\.env'
if (-not (Test-Path -LiteralPath $envPath)) { throw "Backend/.env was not found at $envPath" }
$envLines = Get-Content -LiteralPath $envPath
$mongoLineIndex = -1
for ($i = 0; $i -lt $envLines.Count; $i++) {
  if ($envLines[$i] -match '^\s*MONGO_URI\s*=') { $mongoLineIndex = $i; break }
}
if ($mongoLineIndex -lt 0) { throw 'Backend/.env does not contain MONGO_URI.' }
$mongoUri = ($envLines[$mongoLineIndex] -replace '^\s*MONGO_URI\s*=\s*', '').Trim().Trim('"').Trim("'")
if ($mongoUri -notmatch '^mongodb(?:\+srv)?://') { throw 'MONGO_URI must use a mongodb:// or mongodb+srv:// URL.' }
if ($mongoUri -match '[?&]replicaSet=([^&]+)' -and $Matches[1] -ne 'rs0') { throw "MONGO_URI already specifies replicaSet=$($Matches[1]); update it manually before continuing." }
if ($mongoUri -match '[?&]replicaSet=rs0') {
  $updatedUri = $mongoUri
} elseif ($mongoUri.Contains('?')) {
  $updatedUri = "$mongoUri&replicaSet=rs0"
} else {
  $updatedUri = "$mongoUri?replicaSet=rs0"
}
$envLines[$mongoLineIndex] = "MONGO_URI=$updatedUri"
$envBackup = "$envPath.codex-backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
Copy-Item -LiteralPath $envPath -Destination $envBackup
Set-Content -LiteralPath $envPath -Value $envLines -Encoding utf8
Write-Host "Backend/.env backup: $envBackup"

Write-Host 'Restarting MongoDB service…'
Restart-Service -Name $service.Name
Start-Sleep -Seconds 3

$mongosh = Get-Command mongosh -ErrorAction SilentlyContinue
if (-not $mongosh) { throw 'MongoDB was configured, but mongosh was not found. Install MongoDB Shell, then run: mongosh "mongodb://127.0.0.1:27017/admin?directConnection=true" --eval "rs.initiate({_id: ''rs0'', members: [{_id: 0, host: ''127.0.0.1:27017''}]})"' }
$adminUri = 'mongodb://127.0.0.1:27017/admin?directConnection=true'
$initialize = "try { rs.status().ok; print('Replica set already initialized') } catch (e) { rs.initiate({_id: 'rs0', members: [{_id: 0, host: '127.0.0.1:27017'}]}); print('Replica set initialized') }"
& $mongosh.Source $adminUri --quiet --eval $initialize
if ($LASTEXITCODE -ne 0) { throw 'mongosh could not initialize the replica set.' }

$ready = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  $state = & $mongosh.Source $adminUri --quiet --eval "try { print(rs.status().myState) } catch (e) { print('0') }" 2>$null
  if (($state | Out-String).Trim() -eq '1') { $ready = $true; break }
  Start-Sleep -Seconds 1
}
if (-not $ready) { throw 'MongoDB replica set did not elect its local member as primary within 30 seconds.' }

Write-Host 'Done. MongoDB replica set rs0 is ready; Backend/.env now uses replicaSet=rs0.' -ForegroundColor Green
Write-Host 'Restart your SecureLens server with npm run dev.'
