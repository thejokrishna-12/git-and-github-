// Shared validation and password visibility for all forms.
const eye = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const eyeOff = eye.replace('</svg>','<path d="M3 3l18 18"/></svg>');
for (const field of document.querySelectorAll('input[type="password"]')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'password-field';
    field.before(wrapper); wrapper.append(field);
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'eye-toggle';
    button.setAttribute('aria-label','Show password'); button.setAttribute('aria-pressed','false');
    button.innerHTML = eye; wrapper.append(button);
    button.addEventListener('click', () => {
        const visible = field.type === 'password';
        field.type = visible ? 'text' : 'password';
        button.innerHTML = visible ? eyeOff : eye;
        button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
        button.setAttribute('aria-pressed', String(visible));
    });
}
for (const field of document.querySelectorAll('input[type="email"], input[type="tel"]')) {
    const email = field.type === 'email';
    const error = document.createElement('span');
    error.className = 'field-error'; error.id = field.id + '-error';
    error.setAttribute('aria-live','polite'); field.after(error);
    field.setAttribute('aria-describedby',error.id);
    if (!email) { field.inputMode = 'numeric'; field.maxLength = 10; }
    function validate() {
        let message = '';
        if (!field.value && field.required) message = email ? 'Enter a valid email ID.' : 'Enter a 10-digit phone number.';
        else if (field.value && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value)) message = 'Enter a valid email ID (example: name@example.com).';
        else if (field.value && !email && !/^[0-9]{10}$/.test(field.value)) message = 'Enter exactly 10 digits.';
        field.setCustomValidity(message); error.textContent = message;
        field.setAttribute('aria-invalid',String(Boolean(message)));
    }
    field.addEventListener('input', () => {
        if (!email && /[^0-9]/.test(field.value)) {
            field.value = field.value.replace(/[^0-9]/g,'');
            validate(); error.textContent = 'Only digits (0–9) are allowed.'; return;
        }
        validate();
    });
    field.addEventListener('blur',validate);
    field.addEventListener('change',validate);
    field.addEventListener('invalid',validate);
    // Validate programmatically populated fields before the form's own handler.
    field.form?.addEventListener('submit',event => {
        validate(); if (!field.checkValidity()) { event.preventDefault(); event.stopImmediatePropagation(); field.reportValidity(); }
    },true);
    field.form?.addEventListener('reset',()=>{field.setCustomValidity('');error.textContent='';field.removeAttribute('aria-invalid');});
}
