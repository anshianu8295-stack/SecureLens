export function showCustomModal({
  title,
  message,
  confirmText = 'Continue',
  cancelText = 'Cancel',
  danger = false,
  inputLabel = '',
  inputPlaceholder = '',
  initialValue = '',
}) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;

    const overlay = document.createElement('div');
    overlay.className = 'custom-modal-backdrop';

    const dialog = document.createElement('section');
    dialog.className = 'custom-modal';
    dialog.setAttribute('role', inputLabel ? 'dialog' : 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');

    const titleElement = document.createElement('h2');
    titleElement.textContent = title;
    titleElement.id = `custom-modal-title-${Date.now()}`;

    const messageElement = document.createElement('p');
    messageElement.textContent = message;
    messageElement.id = `custom-modal-message-${Date.now()}`;

    dialog.setAttribute('aria-labelledby', titleElement.id);
    dialog.setAttribute('aria-describedby', messageElement.id);

    dialog.append(titleElement, messageElement);

    let input = null;

    if (inputLabel) {
      const label = document.createElement('label');
      label.className = 'custom-modal-field';
      label.textContent = inputLabel;

      input = document.createElement('textarea');
      input.placeholder = inputPlaceholder;
      input.value = initialValue;
      input.rows = 3;

      label.append(input);
      dialog.append(label);
    }

    const actions = document.createElement('div');
    actions.className = 'custom-modal-actions';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'custom-modal-cancel';
    cancelButton.textContent = cancelText;

    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.className = `custom-modal-confirm${danger ? ' is-danger' : ''}`;
    confirmButton.textContent = confirmText;

    actions.append(cancelButton, confirmButton);
    dialog.append(actions);
    overlay.append(dialog);

    const finish = (confirmed) => {
      document.removeEventListener('keydown', handleKeydown);
      overlay.remove();

      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }

      resolve({
        confirmed,
        value: input ? input.value.trim() : '',
      });
    };

    const handleKeydown = (event) => {
      if (event.key === 'Escape') finish(false);

      if (event.key === 'Enter' && !input) {
        event.preventDefault();
        finish(true);
      }
    };

    cancelButton.addEventListener('click', () => finish(false));
    confirmButton.addEventListener('click', () => finish(true));

    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) finish(false);
    });

    document.addEventListener('keydown', handleKeydown);
    document.body.append(overlay);
    (input || cancelButton).focus();
  });
}
