import { showCustomModal } from './customModal.js';
const API = '/api';
const $ = (selector, root = document) => root.querySelector(selector);
const tokenKey = 'securelensToken';

const api = async (path, options = {}) => {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // The API and pages share port 5000. Authentication is held in httpOnly cookies.
  const response = await fetch(API + path, {
    ...options,
    headers,
    credentials: 'same-origin',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      data.message || data.error || 'Something went wrong. Please try again.',
    );
    error.status = response.status;
    throw error;
  }
  return data;
};

const clearLocalSession = () => {
  // Remove old frontend-only tokens from earlier builds. They are not used for auth.
  localStorage.removeItem(tokenKey);
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};
const fullName = (user) => (user && (user.name || user.fullName)) || 'SecureLens customer';
const userId = (user) => (user && (user.id || user._id)) || '';
const escapeHtml = (value) =>
  String(value == null ? '' : value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char],
  );
const profileImageUrl = (value) =>
  value ? (value.startsWith('http') ? value : value.startsWith('/') ? value : `/${value}`) : '';
const formObject = (form) => Object.fromEntries(new FormData(form).entries());
const go = (path) => {
  window.location.href = path;
};
const formatError = (error) => {
  if (error.status === 403)
    return 'This account is blocked or you do not have permission to use this page.';
  if (error.status === 429) return error.message || 'Please wait a little before trying again.';
  return error.message || 'Something went wrong. Please try again.';
};

const showMessage = (form, message, kind = 'info') => {
  if (!form) return;
  let box = form.querySelector('.form-message');
  if (!box) {
    box = document.createElement('div');
    box.className = 'form-message';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    form.prepend(box);
  }
  box.textContent = String(message || '');
  box.className = `form-message ${kind}`;
  box.hidden = !message;
};

const setBusy = (button, busy, label) => {
  if (!button) return;
  if (busy) {
    if (!button.dataset.label) button.dataset.label = button.textContent;
    button.disabled = true;
    button.textContent = label || 'Please wait…';
  } else {
    button.disabled = false;
    button.textContent = button.dataset.label || 'Submit';
    delete button.dataset.label;
  }
};

const showToast = (message, type = 'success') => {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.setAttribute('role', 'status');
  Object.assign(toast.style, {
    position: 'fixed',
    right: '22px',
    bottom: '22px',
    zIndex: '50',
    padding: '14px 18px',
    borderRadius: '10px',
    background: type === 'error' ? '#fff0f0' : '#e9f7f0',
    color: type === 'error' ? '#9d2630' : '#176c4e',
    boxShadow: '0 8px 25px #18243a20',
  });
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3500);
};

const storeOtpTiming = (data = {}) => {
  sessionStorage.setItem('otpExpiresIn', String(Number(data.expiresIn) || 60));
  sessionStorage.setItem('otpResendIn', String(Number(data.resendIn) || 30));
  sessionStorage.setItem('otpRequestedAt', String(Date.now()));
};
const countdownText = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

function bindPasswordStrength(input, output) {
  if (!input || !output) return;
  const update = () => {
    const value = input.value;
    const score = [
      value.length >= 8,
      /[A-Z]/.test(value),
      /[a-z]/.test(value),
      /\d/.test(value),
    ].filter(Boolean).length;
    output.dataset.level = String(score);
    output.textContent = value
      ? [
          'Add uppercase, lowercase, number and 8+ characters',
          'Weak password',
          'Fair password',
          'Good password',
          'Strong password',
        ][score]
      : 'Use uppercase, lowercase and a number';
  };
  input.addEventListener('input', update);
  update();
}

function bindPasswordVisibility(root = document) {
  root.querySelectorAll('input[type="password"]').forEach((input) => {
    if (input.dataset.visibilityToggleReady === 'true') return;

    const wrapper = document.createElement('div');
    wrapper.className = 'password-input-wrap';
    input.before(wrapper);
    wrapper.append(input);

    const button = document.createElement('button');
    button.className = 'password-visibility-toggle';
    button.type = 'button';
    button.textContent = 'Show';
    button.setAttribute('aria-pressed', 'false');
    const label = input.labels?.[0]?.textContent?.trim() || '';
    const passwordName = label || 'password';
    button.setAttribute('aria-label', `Show ${passwordName.toLowerCase()}`);
    button.title = `Show ${passwordName.toLowerCase()}`;
    button.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(show));
      button.setAttribute('aria-label', `${show ? 'Hide' : 'Show'} ${passwordName.toLowerCase()}`);
      button.title = `${show ? 'Hide' : 'Show'} ${passwordName.toLowerCase()}`;
      input.focus({ preventScroll: true });
    });
    wrapper.append(button);
    input.dataset.visibilityToggleReady = 'true';
  });
}

function startOtpTimer(expiresIn, resendIn) {
  const label = $('#otp-timer');
  if (!label) return;
  const expires = Number(expiresIn) || Number(sessionStorage.getItem('otpExpiresIn')) || 60;
  const resend = Number(resendIn) || Number(sessionStorage.getItem('otpResendIn')) || 30;
  const requestedAt = Number(sessionStorage.getItem('otpRequestedAt')) || Date.now();
  const elapsed = Math.max(0, Math.floor((Date.now() - requestedAt) / 1000));
  let expiresLeft = Math.max(0, expires - elapsed);
  let resendLeft = Math.max(0, resend - elapsed);
  const button = $('#resend-otp');

  const render = () => {
    label.textContent =
      expiresLeft > 0
        ? `Code expires in ${countdownText(expiresLeft)}`
        : 'Code expired. Request a new one.';
    if (button) {
      button.disabled = resendLeft > 0;
      button.textContent =
        resendLeft > 0 ? `Resend in ${countdownText(resendLeft)}` : 'Resend code';
    }
  };
  window.clearInterval(window.otpClock);
  render();
  window.otpClock = window.setInterval(() => {
    expiresLeft = Math.max(0, expiresLeft - 1);
    resendLeft = Math.max(0, resendLeft - 1);
    render();
    if (!expiresLeft && !resendLeft) window.clearInterval(window.otpClock);
  }, 1000);
  window.resetOtpTimer = (timers) => {
    storeOtpTiming(timers);
    startOtpTimer(timers && timers.expiresIn, timers && timers.resendIn);
  };
}

function bindOtpBoxes(form) {
  const boxes = Array.from(form.querySelectorAll('[data-otp-digit]'));
  const hidden = $('#otp', form);
  if (!boxes.length || !hidden) return;
  const updateValue = () => {
    hidden.value = boxes.map((box) => box.value).join('');
  };
  boxes.forEach((box, index) => {
    box.addEventListener('input', () => {
      box.value = box.value.replace(/\D/g, '').slice(-1);
      updateValue();
      if (box.value && boxes[index + 1]) boxes[index + 1].focus();
    });
    box.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && !box.value && boxes[index - 1]) boxes[index - 1].focus();
      if (event.key === 'ArrowLeft' && boxes[index - 1]) boxes[index - 1].focus();
      if (event.key === 'ArrowRight' && boxes[index + 1]) boxes[index + 1].focus();
    });
    box.addEventListener('paste', (event) => {
      const digits = (event.clipboardData?.getData('text') || '')
        .replace(/\D/g, '')
        .slice(0, boxes.length);
      if (!digits) return;
      event.preventDefault();
      boxes.forEach((cell, cellIndex) => {
        cell.value = digits[cellIndex] || '';
      });
      updateValue();
      boxes[Math.min(digits.length, boxes.length) - 1]?.focus();
    });
  });
  form.addEventListener('submit', updateValue, true);
}

async function initRegister() {
  const form = $('#register-form');
  if (!form) return;
  const password = $('#password', form);
  const confirmation = $('#confirmPassword', form);
  const name = $('#name', form);
  bindPasswordStrength(password, $('#password-strength', form));
  const updateNameValidity = () => {
    if (!name) return;
    const value = name.value.trim();
    const valid =
      value.length >= 2 && value.length <= 50 && /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(value);
    name.setCustomValidity(
      valid ? '' : 'Use 2-50 letters, spaces, apostrophes, periods, or hyphens.',
    );
  };
  const updateConfirmationValidity = () => {
    if (password && confirmation) {
      confirmation.setCustomValidity(
        confirmation.value === password.value ? '' : 'Passwords do not match.',
      );
    }
  };
  name?.addEventListener('input', updateNameValidity);
  password?.addEventListener('input', updateConfirmationValidity);
  confirmation?.addEventListener('input', updateConfirmationValidity);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    updateNameValidity();
    updateConfirmationValidity();
    if (!form.checkValidity()) {
      showMessage(
        form,
        confirmation?.validity.customError
          ? 'Passwords do not match.'
          : name?.validity.customError
            ? name.validationMessage
            : 'Please complete every field with valid information.',
        'error',
      );
      form.querySelector(':invalid')?.focus();
      return;
    }
    const values = formObject(form);
    values.name = values.name.trim();
    values.email = values.email.trim().toLowerCase();
    values.phone = values.phone.replace(/\D/g, '');
    const button = $('button[type="submit"]', form);
    setBusy(button, true, 'Creating account…');
    try {
      const data = await api('/auth/register', { method: 'POST', body: JSON.stringify(values) });
      sessionStorage.setItem('pendingEmail', values.email);
      sessionStorage.setItem('otpPurpose', 'register');
      storeOtpTiming(data);
      showMessage(
        form,
        data.message || 'Account details saved. Check your email for the verification code.',
        'success',
      );
      window.setTimeout(() => go('verify-otp.html'), 650);
    } catch (error) {
      showMessage(form, formatError(error), 'error');
    } finally {
      setBusy(button, false);
    }
  });
}

async function initLogin(admin = false) {
  const form = $('#login-form');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = formObject(form);
    const button = $('button[type="submit"]', form);
    setBusy(button, true, 'Signing in…');
    try {
      const payload = admin
        ? { email: values.email, password: values.password }
        : {
            identifier: values.identifier,
            password: values.password,
            remember: Boolean($('[name="remember"]', form)?.checked),
          };
      const data = await api(admin ? '/auth/admin/login' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const user = data.user || data.admin || {};
      if (admin && user.role && user.role !== 'admin')
        throw new Error('This account is not an admin account.');
      showMessage(form, data.message || 'Signed in successfully.', 'success');
      window.setTimeout(() => go(admin ? '../admin/customers.html' : 'profile.html'), 450);
    } catch (error) {
      showMessage(form, formatError(error), 'error');
    } finally {
      setBusy(button, false);
    }
  });
}

let googleIdentityScriptPromise;
function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleIdentityScriptPromise) {
    googleIdentityScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.dataset.googleIdentityServices = 'true';
      script.onload = () =>
        window.google?.accounts?.id
          ? resolve()
          : reject(
              new Error('Google sign-in could not be loaded. Refresh the page and try again.'),
            );
      script.onerror = () =>
        reject(new Error('Google sign-in could not be loaded. Check your internet connection.'));
      document.head.appendChild(script);
    });
  }
  return googleIdentityScriptPromise;
}

async function initGoogleSignIn() {
  const slot = $('#google-signin-button');
  if (!slot) return;
  const form = $('#login-form') || $('#register-form');
  const status = $('#google-signin-status');
  const showUnavailable = (message) => {
    const button = document.createElement('button');
    button.className = 'google-signin-placeholder';
    button.type = 'button';
    button.disabled = true;
    const mark = document.createElement('span');
    mark.className = 'google-brand-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = 'G';
    const label = document.createElement('span');
    label.textContent =
      slot.dataset.buttonText === 'signup_with' ? 'Sign up with Google' : 'Sign in with Google';
    button.append(mark, label);
    slot.replaceChildren(button);
    if (status) status.textContent = message;
  };

  try {
    const config = await api('/auth/google-config');
    if (!config.clientId) {
      showUnavailable(
        'Google sign-in needs a Web OAuth Client ID in Backend/.env before it can be used.',
      );
      return;
    }

    await loadGoogleIdentityServices();
    if (status) status.textContent = '';
    window.google.accounts.id.initialize({
      client_id: config.clientId,
      auto_select: false,
      callback: async (response) => {
        if (!response?.credential) {
          showMessage(
            form,
            'Google did not return a sign-in credential. Please try again.',
            'error',
          );
          return;
        }
        try {
          const data = await api('/auth/google', {
            method: 'POST',
            body: JSON.stringify({
              credential: response.credential,
              remember: Boolean($('[name="remember"]')?.checked),
            }),
          });
          showMessage(form, data.message || 'Signed in successfully with Google.', 'success');
          window.setTimeout(() => go('profile.html'), 450);
        } catch (error) {
          showMessage(form, formatError(error), 'error');
        }
      },
    });
    const width = Math.min(Math.max(Math.floor(slot.getBoundingClientRect().width), 200), 400);
    window.google.accounts.id.renderButton(slot, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: slot.dataset.buttonText || 'signin_with',
      shape: 'rectangular',
      width,
    });
  } catch (error) {
    showUnavailable(
      error.message || 'Google sign-in is temporarily unavailable. Refresh and try again.',
    );
  }
}

async function initOtp() {
  const form = $('#otp-form');
  if (!form) return;
  const email = $('#otp-email');
  const pendingEmail = sessionStorage.getItem('pendingEmail') || '';
  if (email && !email.value) email.value = pendingEmail;
  const emailLabel = $('#otp-email-label');
  if (emailLabel) emailLabel.textContent = pendingEmail || 'your email address';
  bindOtpBoxes(form);
  startOtpTimer();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = formObject(form);
    const button = $('button[type="submit"]', form);
    setBusy(button, true, 'Verifying…');
    try {
      const data = await api('/auth/verify-otp', { method: 'POST', body: JSON.stringify(values) });
      sessionStorage.removeItem('pendingEmail');
      sessionStorage.removeItem('otpExpiresIn');
      sessionStorage.removeItem('otpResendIn');
      sessionStorage.removeItem('otpRequestedAt');
      showMessage(form, data.message || 'Your email is verified.', 'success');
      window.setTimeout(() => go('profile.html'), 650);
    } catch (error) {
      showMessage(form, formatError(error), 'error');
    } finally {
      setBusy(button, false);
    }
  });

  const resendButton = $('#resend-otp');
  if (resendButton)
    resendButton.addEventListener('click', async () => {
      setBusy(resendButton, true, 'Sending…');
      try {
        const data = await api('/auth/resend-otp', {
          method: 'POST',
          body: JSON.stringify({
            email: (email && email.value) || pendingEmail,
            purpose: sessionStorage.getItem('otpPurpose') || 'register',
          }),
        });
        if (window.resetOtpTimer) window.resetOtpTimer(data);
        showMessage(
          form,
          data.message || 'A new code has been sent. Check your inbox and spam folder.',
          'success',
        );
      } catch (error) {
        showMessage(form, formatError(error), 'error');
      } finally {
        setBusy(resendButton, false);
        if (window.resetOtpTimer) startOtpTimer();
      }
    });
}

async function initForgot() {
  const form = $('#forgot-form');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = formObject(form);
    const button = $('button[type="submit"]', form);
    setBusy(button, true, 'Sending code…');
    try {
      const data = await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      sessionStorage.setItem('pendingEmail', values.email);
      sessionStorage.setItem('otpPurpose', 'reset');
      storeOtpTiming(data);
      showMessage(
        form,
        data.message || 'If this email has an account, a reset code has been sent.',
        'success',
      );
      window.setTimeout(() => go('reset-password.html'), 650);
    } catch (error) {
      showMessage(form, formatError(error), 'error');
    } finally {
      setBusy(button, false);
    }
  });
}

async function initReset() {
  const form = $('#reset-form');
  if (!form) return;
  const email = $('#reset-email');
  if (email && !email.value) email.value = sessionStorage.getItem('pendingEmail') || '';
  bindPasswordStrength($('#newPassword', form), $('.password-strength', form));
  startOtpTimer();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = formObject(form);
    const button = $('button[type="submit"]', form);
    setBusy(button, true, 'Updating password…');
    try {
      const data = await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      sessionStorage.removeItem('pendingEmail');
      sessionStorage.removeItem('otpExpiresIn');
      sessionStorage.removeItem('otpResendIn');
      sessionStorage.removeItem('otpRequestedAt');
      showMessage(
        form,
        data.message || 'Password reset complete. Sign in with your new password.',
        'success',
      );
      window.setTimeout(() => go('login.html'), 850);
    } catch (error) {
      showMessage(form, formatError(error), 'error');
    } finally {
      setBusy(button, false);
    }
  });
  const resendButton = $('#resend-otp');
  if (resendButton)
    resendButton.addEventListener('click', async () => {
      setBusy(resendButton, true, 'Sending…');
      try {
        const data = await api('/auth/resend-otp', {
          method: 'POST',
          body: JSON.stringify({ email: email.value, purpose: 'reset' }),
        });
        if (window.resetOtpTimer) window.resetOtpTimer(data);
        showMessage(form, data.message || 'A fresh reset code has been sent.', 'success');
      } catch (error) {
        showMessage(form, formatError(error), 'error');
      } finally {
        setBusy(resendButton, false);
        if (window.resetOtpTimer) startOtpTimer();
      }
    });
}

async function requireCustomer() {
  try {
    const data = await api('/auth/me');
    const user = data.user || data.customer || {};
    if (user.role === 'admin') {
      go('../admin/customers.html');
      return null;
    }
    return user;
  } catch (error) {
    clearLocalSession();
    showToast(formatError(error), 'error');
    window.setTimeout(() => go('login.html'), 700);
    return null;
  }
}

const updateAvatar = (user) => {
  const avatar = $('#profile-avatar');
  if (!avatar) return;
  const src = profileImageUrl(user.profileImage || user.avatar);
  avatar.innerHTML = src
    ? `<img src="${escapeHtml(src)}" alt="Profile photo">`
    : escapeHtml((fullName(user).trim()[0] || 'S').toUpperCase());
};

function fillProfile(user) {
  const put = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value || '—';
  };
  put('profile-name-detail', fullName(user));
  put('profile-email-detail', user.email);
  put('profile-name', fullName(user));
  put('profile-email', user.email);
  put('profile-phone', user.phone);
  put('profile-company', user.company);
  put('welcome-name', fullName(user).split(' ')[0] || 'there');
  updateAvatar(user);
  const preview = $('#profile-image-preview');
  if (preview) {
    const src = profileImageUrl(user.profileImage);
    preview.src = src;
    preview.hidden = !src;
  }
}

async function initProfile() {
  const user = await requireCustomer();
  if (!user) return;
  fillProfile(user);
  await initAddressPreview();
  const imageForm = $('#profile-image-form');
  if (imageForm)
    imageForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const fileInput = $('#profile-image-file');
      if (!fileInput || !fileInput.files.length) {
        showMessage(imageForm, 'Choose an image first.', 'error');
        return;
      }
      const image = fileInput.files[0];
      if (!/^image\/(jpeg|png|webp)$/.test(image.type)) {
        showMessage(imageForm, 'Choose a JPG, PNG, or WEBP image.', 'error');
        return;
      }
      if (image.size > 2 * 1024 * 1024) {
        showMessage(imageForm, 'The image must be 2 MB or smaller.', 'error');
        return;
      }
      const button = $('button[type="submit"]', imageForm);
      const formData = new FormData();
      formData.append('image', image);
      setBusy(button, true, 'Uploading…');
      try {
        const data = await api('/auth/profile/image', { method: 'POST', body: formData });
        fillProfile(data.user || data);
        showMessage(imageForm, data.message || 'Profile image updated.', 'success');
      } catch (error) {
        showMessage(imageForm, formatError(error), 'error');
      } finally {
        setBusy(button, false);
      }
    });
  const passwordForm = $('#change-password-form');
  if (passwordForm) bindChangePassword(passwordForm);
}

async function initEditProfile() {
  const user = await requireCustomer();
  if (!user) return;
  fillProfile(user);
  const form = $('#edit-profile-form');
  if (form) {
    $('#edit-name').value = user.name || '';
    $('#edit-phone').value = user.phone || '';
    $('#edit-company').value = user.company || '';
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = $('button[type="submit"]', form);
      setBusy(button, true, 'Saving…');
      try {
        const data = await api('/auth/profile', {
          method: 'PUT',
          body: JSON.stringify({
            name: $('#edit-name').value,
            phone: $('#edit-phone').value,
            company: $('#edit-company').value,
          }),
        });
        fillProfile(data.user || data);
        showMessage(form, data.message || 'Profile updated.', 'success');
        window.setTimeout(() => go('profile.html'), 600);
      } catch (error) {
        showMessage(form, formatError(error), 'error');
      } finally {
        setBusy(button, false);
      }
    });
  }

  const emailRequest = $('#email-request-form');
  const pendingEmail = sessionStorage.getItem('newEmail');
  if (pendingEmail && $('#email-verify-panel')) {
    $('#email-verify-panel').hidden = false;
    if ($('#new-email')) $('#new-email').value = pendingEmail;
    startOtpTimer();
  }
  if (emailRequest)
    emailRequest.addEventListener('submit', async (event) => {
      event.preventDefault();
      const newEmail = $('#new-email').value.trim();
      const button = $('button[type="submit"]', emailRequest);
      setBusy(button, true, 'Sending code…');
      try {
        const data = await api('/auth/email-change/request', {
          method: 'POST',
          body: JSON.stringify({ newEmail }),
        });
        sessionStorage.setItem('newEmail', newEmail);
        storeOtpTiming(data);
        $('#email-verify-panel').hidden = false;
        showMessage(
          emailRequest,
          data.message || `We sent a verification code to ${newEmail}.`,
          'success',
        );
        startOtpTimer(data.expiresIn, data.resendIn);
        $('#email-change-otp').focus();
      } catch (error) {
        showMessage(emailRequest, formatError(error), 'error');
      } finally {
        setBusy(button, false);
      }
    });

  const emailVerify = $('#email-verify-form');
  if (emailVerify)
    emailVerify.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = $('button[type="submit"]', emailVerify);
      setBusy(button, true, 'Verifying…');
      try {
        const data = await api('/auth/email-change/verify', {
          method: 'POST',
          body: JSON.stringify({
            newEmail: sessionStorage.getItem('newEmail') || $('#new-email').value,
            otp: $('#email-change-otp').value,
          }),
        });
        sessionStorage.removeItem('newEmail');
        showMessage(emailVerify, data.message || 'Email address updated.', 'success');
        window.setTimeout(() => go('profile.html'), 650);
      } catch (error) {
        showMessage(emailVerify, formatError(error), 'error');
      } finally {
        setBusy(button, false);
      }
    });
  const emailResend = $('#resend-otp');
  if (emailResend)
    emailResend.addEventListener('click', async () => {
      const newEmail = sessionStorage.getItem('newEmail') || $('#new-email')?.value.trim();
      if (!newEmail) return;
      setBusy(emailResend, true, 'Sending…');
      try {
        const data = await api('/auth/email-change/request', {
          method: 'POST',
          body: JSON.stringify({ newEmail }),
        });
        storeOtpTiming(data);
        if (window.resetOtpTimer) window.resetOtpTimer(data);
        showMessage(emailRequest, data.message || `A new code was sent to ${newEmail}.`, 'success');
      } catch (error) {
        showMessage(emailRequest, formatError(error), 'error');
      } finally {
        setBusy(emailResend, false);
        if (window.resetOtpTimer) startOtpTimer();
      }
    });
  const passwordForm = $('#change-password-form');
  if (passwordForm) bindChangePassword(passwordForm);
}

function bindChangePassword(form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = formObject(form);
    const button = $('button[type="submit"]', form);
    setBusy(button, true, 'Updating password…');
    try {
      const data = await api('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify(values),
      });
      showMessage(form, data.message || 'Password changed successfully.', 'success');
      form.reset();
    } catch (error) {
      showMessage(form, formatError(error), 'error');
    } finally {
      setBusy(button, false);
    }
  });
}

const addressFields = [
  'label',
  'fullName',
  'company',
  'phone',
  'line1',
  'line2',
  'landmark',
  'city',
  'state',
  'pincode',
  'isDefault',
];
const addressData = (form) => {
  const values = formObject(form);
  values.isDefault = $('#address-default', form)?.checked || false;
  return values;
};

function addressCard(address) {
  const id = userId(address);
  const lines = [
    address.line1,
    address.line2,
    address.landmark,
    address.city,
    address.state,
    address.pincode,
  ]
    .filter(Boolean)
    .map(escapeHtml)
    .join(', ');
  return `<article class="card address-card ${address.isDefault ? 'default' : ''}">
    <div class="inline-between"><h2>${escapeHtml(address.label || 'Address')}</h2>${address.isDefault ? '<span class="badge green">DEFAULT</span>' : ''}</div>
    <p><strong>${escapeHtml(address.fullName || '')}</strong>${address.company ? `<br>${escapeHtml(address.company)}` : ''}</p>
    <p>${lines}</p><p class="card-desc">${escapeHtml(address.phone || '')}</p>
    <div class="address-actions">${address.isDefault ? '' : `<button class="btn btn-secondary btn-small" data-default="${escapeHtml(id)}" type="button">Make default</button>`}
      <button class="btn btn-secondary btn-small" data-edit="${escapeHtml(id)}" type="button">Edit</button>
      <button class="btn btn-secondary btn-small" data-delete="${escapeHtml(id)}" type="button">Delete</button></div>
  </article>`;
}

async function initAddresses() {
  const user = await requireCustomer();
  if (!user) return;
  const list = $('#address-list');
  const form = $('#address-form');
  const modal = $('#address-modal');
  if (!list || !form) return;
  const pincodeInput = $('#pincode', form);
  pincodeInput?.addEventListener('input', () => {
    const digitsOnly = pincodeInput.value.replace(/\D/g, '').slice(0, 6);
    if (pincodeInput.value !== digitsOnly) pincodeInput.value = digitsOnly;
  });
  let addresses = [];
  const close = () => {
    if (modal) modal.classList.remove('open');
    modal?.setAttribute('aria-hidden', 'true');
    showMessage(form, '', 'info');
  };
  const load = async () => {
    try {
      const data = await api('/addresses');
      addresses = data.addresses || data.items || [];
      const count = $('#address-count');
      if (count)
        count.textContent = `${addresses.length} saved ${addresses.length === 1 ? 'location' : 'locations'}`;
      list.innerHTML = addresses.length
        ? addresses.map(addressCard).join('')
        : '<div class="card empty-state">No saved address yet. Add a delivery address to your account.</div>';
    } catch (error) {
      list.innerHTML = `<div class="form-message show error">${escapeHtml(formatError(error))}</div>`;
    }
  };
  await load();
  const open = (item) => {
    form.reset();
    $('#address-id').value = item ? userId(item) : '';
    for (const key of addressFields) {
      const element = $(`[name="${key}"]`, form);
      if (!element) continue;
      if (key === 'isDefault') element.checked = Boolean(item && item.isDefault);
      else element.value = (item && item[key]) || (key === 'label' ? 'Home' : '');
    }
    const title = $('#address-modal-title');
    if (title) title.textContent = item ? 'Edit address' : 'Add a new address';
    modal?.classList.add('open');
    modal?.setAttribute('aria-hidden', 'false');
    $('#fullName').focus();
  };
  $('#add-address')?.addEventListener('click', () => open(null));
  $('#close-address-modal')?.addEventListener('click', close);
  $('#cancel-address')?.addEventListener('click', close);
  modal?.addEventListener('click', (event) => {
    if (event.target === modal) close();
  });
  modal?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal?.classList.contains('open')) close();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const id = $('#address-id').value;
    const button = $('button[type="submit"]', form);
    setBusy(button, true, 'Saving…');
    try {
      await api('/addresses' + (id ? `/${encodeURIComponent(id)}` : ''), {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(addressData(form)),
      });
      close();
      await load();
      showToast(id ? 'Address updated.' : 'Address added.');
    } catch (error) {
      showMessage(form, formatError(error), 'error');
    } finally {
      setBusy(button, false);
    }
  });
  list.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const id = button.dataset.default || button.dataset.delete || button.dataset.edit;
    if (button.dataset.edit) {
      const item = addresses.find((address) => userId(address) === id);
      if (item) open(item);
      return;
    }
    if (button.dataset.delete) {
      const answer = await showCustomModal({
        title: 'Delete saved address?',
        message: 'Delete this saved address?',
        confirmText: 'Delete address',
        cancelText: 'Keep address',
        danger: true,
      });

      if (!answer.confirmed) return;
      try {
        await api(`/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await load();
        showToast('Address deleted.');
      } catch (error) {
        showToast(formatError(error), 'error');
      }
      return;
    }
    if (button.dataset.default) {
      try {
        await api(`/addresses/${encodeURIComponent(id)}/default`, {
          method: 'PATCH',
          body: JSON.stringify({}),
        });
        await load();
        showToast('Default address updated.');
      } catch (error) {
        showToast(formatError(error), 'error');
      }
    }
  });
}

async function initAdminCustomers() {
  try {
    const session = await api('/auth/admin/me');
    if (session.user && session.user.role && session.user.role !== 'admin')
      throw new Error('Admin access required.');
  } catch (error) {
    clearLocalSession();
    if (error.status !== 401) showToast(formatError(error), 'error');
    window.setTimeout(() => go('login.html'), 450);
    return;
  }

  const body = $('#users-body');
  const search = $('#user-search');
  const status = $('#user-status');
  const pageLabel = $('#page-label');
  const previous = $('#page-prev');
  const next = $('#page-next');
  let page = 1;
  let totalPages = 1;
  let searchTimer;
  const load = async () => {
    if (!body) return;
    body.innerHTML = '<tr><td colspan="6">Loading users…</td></tr>';
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (search && search.value.trim()) params.set('search', search.value.trim());
    if (status && status.value !== 'all') params.set('status', status.value);
    try {
      const data = await api('/admin/users?' + params.toString());
      const users = data.users || [];
      page = Number(data.page || page);
      totalPages = Number(data.totalPages || 1);
      body.innerHTML = users.length
        ? users
            .map(
              (user) => `<tr>
        <td><strong>${escapeHtml(fullName(user))}</strong></td><td>${escapeHtml(user.email)}</td>
        <td>${escapeHtml(user.phone || '—')}</td><td>${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
        <td><span class="badge ${user.isBlocked ? 'red' : 'green'}">${user.isBlocked ? 'Blocked' : 'Active'}</span></td>
        <td><button class="btn btn-secondary btn-small" data-user-id="${escapeHtml(userId(user))}" data-blocked="${String(Boolean(user.isBlocked))}" type="button">${user.isBlocked ? 'Unblock' : 'Block'}</button></td>
      </tr>`,
            )
            .join('')
        : '<tr><td colspan="6" class="empty-state">No customers match this search.</td></tr>';
      if (pageLabel)
        pageLabel.textContent = `Page ${page} of ${totalPages} · ${data.total || users.length} customers`;
      if (previous) previous.disabled = page <= 1;
      if (next) next.disabled = page >= totalPages;
      const stats = data.stats || {};
      if ($('#stat-customers'))
        $('#stat-customers').textContent = stats.totalCustomers ?? data.total ?? 0;
      if ($('#stat-blocked')) $('#stat-blocked').textContent = stats.blockedCount ?? 0;
      if ($('#stat-new')) $('#stat-new').textContent = stats.newThisMonth ?? 0;
    } catch (error) {
      body.innerHTML = `<tr><td colspan="6" class="empty-state">${escapeHtml(formatError(error))}</td></tr>`;
      if (error.status === 401 || error.status === 403) {
        clearLocalSession();
        window.setTimeout(() => go('login.html'), 600);
      }
    }
  };

  search?.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      page = 1;
      load();
    }, 300);
  });
  status?.addEventListener('change', () => {
    page = 1;
    load();
  });
  $('#clear-search')?.addEventListener('click', () => {
    if (search) search.value = '';
    if (status) status.value = 'all';
    page = 1;
    load();
    search?.focus();
  });
  previous?.addEventListener('click', () => {
    if (page > 1) {
      page -= 1;
      load();
    }
  });
  next?.addEventListener('click', () => {
    if (page < totalPages) {
      page += 1;
      load();
    }
  });
  body?.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-user-id]');
    if (!button) return;
    const blocked = button.dataset.blocked === 'true';
    const action = blocked ? 'unblock' : 'block';
    const answer = await showCustomModal({
      title: `${blocked ? 'Unblock' : 'Block'} customer?`,
      message: `Are you sure you want to ${action} this customer?`,
      confirmText: blocked ? 'Unblock customer' : 'Block customer',
      cancelText: 'Go back',
      danger: !blocked,
    });

    if (!answer.confirmed) return;
    try {
      await api(`/admin/users/${encodeURIComponent(button.dataset.userId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isBlocked: !blocked }),
      });
      await load();
      showToast(blocked ? 'Customer unblocked.' : 'Customer blocked.');
    } catch (error) {
      showToast(formatError(error), 'error');
    }
  });
  $('#admin-logout')?.addEventListener('click', async (event) => {
    event.preventDefault();
    try {
      await api('/auth/admin/logout', { method: 'POST' });
    } catch (_) {
      /* Continue to sign-in. */
    }
    clearLocalSession();
    go('login.html');
  });
  await load();
}

function initHome() {
  $('#logout-button')?.addEventListener('click', async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch (_) {
      /* Continue to sign-in. */
    }
    clearLocalSession();
    go('login.html');
  });
  const accountLink = $('#home-account-link');
  if (accountLink) {
    api('/auth/me')
      .then(() => {
        accountLink.href = '/pages/user/profile.html';
        accountLink.setAttribute('aria-label', 'View my account');
      })
      .catch(() => {
        accountLink.href = '/pages/user/login.html';
        accountLink.setAttribute('aria-label', 'Sign in to your account');
      });
  }
}

async function initAddressPreview() {
  const box = $('#default-address-preview');
  if (!box) return;
  try {
    const data = await api('/addresses');
    const items = data.addresses || data.items || [];
    const address = items.find((item) => item.isDefault) || items[0];
    box.innerHTML = address
      ? `<div class="inline-between"><strong>${escapeHtml(address.label || 'Saved address')}</strong>${address.isDefault ? '<span class="badge green">DEFAULT</span>' : ''}</div>
        <p><strong>${escapeHtml(address.fullName || '')}</strong></p>
        <p>${escapeHtml([address.line1, address.line2, address.landmark, address.city, address.state, address.pincode].filter(Boolean).join(', '))}</p>
        <p>${escapeHtml(address.phone || '')}</p>`
      : 'No saved address yet. <a href="addresses.html">Add an address</a>';
  } catch (error) {
    box.textContent = formatError(error);
  }
}

export function initializeAuthPageBehaviors() {
  bindPasswordVisibility();
  initRegister();
  const login = $('#login-form');
  if (login) initLogin(login.dataset.admin === 'true');
  initGoogleSignIn();
  if ($('#otp-form')) initOtp();
  if ($('#forgot-form')) initForgot();
  if ($('#reset-form')) initReset();
  if ($('#profile-image-form')) initProfile();
  if ($('#edit-profile-form')) initEditProfile();
  if ($('#address-list')) initAddresses();
  if ($('#users-body')) initAdminCustomers();
  initHome();
}

// Forms opt out of browser popups so this single handler can show consistent errors.
document.addEventListener(
  'submit',
  (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.hasAttribute('novalidate')) return;
    const password = form.querySelector('[name="password"], [name="newPassword"]');
    const confirmation = form.querySelector('[name="confirmPassword"]');
    if (password && confirmation) {
      confirmation.setCustomValidity(
        password.value === confirmation.value ? '' : 'Passwords do not match.',
      );
    }
    if (!form.checkValidity()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      showMessage(
        form,
        confirmation && confirmation.validity.customError
          ? 'Passwords do not match.'
          : 'Please check the highlighted fields.',
        'error',
      );
      form.querySelector(':invalid')?.focus();
    }
  },
  true,
);
