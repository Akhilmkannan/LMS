document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('payment-form');
  const courseSelect = document.getElementById('payment-course');
  const amountInput = document.getElementById('payment-amount');
  const message = document.querySelector('[data-payment-message]');
  const receiptBox = document.querySelector('[data-receipt-box]');
  const params = new URLSearchParams(window.location.search);

  function setMessage(text, isError) {
    if (!message) {
      return;
    }

    message.textContent = text;
    message.classList.toggle('error', Boolean(isError));
  }

  function setReceipt(payment) {
    if (!receiptBox) {
      return;
    }

    receiptBox.classList.add('show');
    receiptBox.innerHTML = `
      <strong>Receipt ${payment.receiptNo}</strong><br>
      Student: ${payment.studentName}<br>
      Course: ${payment.course}<br>
      Amount: $${payment.amount}<br>
      Status: ${payment.status}<br>
      Email: ${payment.email}
    `;
  }

  function updateAmountFromCourse() {
    const selected = courseSelect.options[courseSelect.selectedIndex];
    if (selected && selected.dataset.amount) {
      amountInput.value = selected.dataset.amount;
    }
  }

  function prefillFromUrl() {
    const course = params.get('course');
    const amount = params.get('amount');

    if (course) {
      const option = Array.from(courseSelect.options).find(function (item) {
        return item.value.toLowerCase() === course.toLowerCase();
      });
      if (option) {
        option.selected = true;
      }
    }

    if (amount) {
      amountInput.value = amount;
      return;
    }

    updateAmountFromCourse();
  }

  if (courseSelect) {
    courseSelect.addEventListener('change', updateAmountFromCourse);
    prefillFromUrl();
  }

  if (!form) {
    return;
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();

    const payment = {
      studentName: document.getElementById('student-name').value.trim(),
      email: document.getElementById('payment-email').value.trim().toLowerCase(),
      course: courseSelect.value,
      amount: amountInput.value,
      method: document.getElementById('payment-method').value,
      transactionRef: document.getElementById('transaction-ref').value.trim(),
    };

    if (!payment.studentName || !payment.email || !payment.course || !payment.amount || !payment.method) {
      setMessage('Please fill all required payment fields.', true);
      return;
    }

    setMessage('Processing payment and preparing receipt...', false);

    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payment),
      });
      const result = await response.json().catch(function () {
        return {};
      });

      if (!response.ok) {
        throw new Error(result.error || 'Payment failed. Please try again.');
      }

      setMessage('Payment saved. Receipt sent to the entered email.', false);
      setReceipt(result.payment);
      form.reset();
      updateAmountFromCourse();
    } catch (error) {
      setMessage(error.message, true);
    }
  });
});
