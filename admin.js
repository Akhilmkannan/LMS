document.addEventListener('DOMContentLoaded', function () {
  const adminForm = document.querySelector('.admin-card');
  const messageContainer = document.createElement('p');
  messageContainer.style.marginTop = '12px';
  messageContainer.style.color = '#111';
  if (adminForm) {
    adminForm.appendChild(messageContainer);
  }

  async function loadPaymentRecords() {
    const tableBody = document.querySelector('[data-payment-records]');
    if (!tableBody) {
      return;
    }

    try {
      const response = await fetch('/api/payments', {
        credentials: 'same-origin',
      });
      const payments = await response.json();

      if (!response.ok) {
        tableBody.innerHTML = `<tr><td colspan="6" style="padding:12px;color:#b91c1c;">${payments.error || 'Unable to load payment records.'}</td></tr>`;
        return;
      }

      if (!payments.length) {
        tableBody.innerHTML = '<tr><td colspan="6" style="padding:12px;color:#64748b;">No payments found yet.</td></tr>';
        return;
      }

      tableBody.innerHTML = '';
      payments.forEach(function (payment) {
        const row = document.createElement('tr');
        [
          payment.receiptNo,
          payment.studentName,
          payment.email,
          payment.course,
          `$${payment.amount}`,
          payment.status,
        ].forEach(function (value) {
          const cell = document.createElement('td');
          cell.style.padding = '12px';
          cell.style.borderBottom = '1px solid #edf2f7';
          cell.textContent = value;
          row.appendChild(cell);
        });
        tableBody.appendChild(row);
      });
    } catch (error) {
      tableBody.innerHTML = '<tr><td colspan="6" style="padding:12px;color:#b91c1c;">Server error loading payment records.</td></tr>';
      console.error(error);
    }
  }

  if (adminForm) {
    adminForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const data = {
        title: document.querySelector('#course-title')?.value.trim(),
        category: document.querySelector('#course-category')?.value.trim(),
        teacher: document.querySelector('#course-teacher')?.value.trim(),
        duration: document.querySelector('#course-duration')?.value.trim(),
        startDate: document.querySelector('#course-start')?.value,
        certificateEnabled: document.querySelector('#certificate-enabled')?.checked,
        certificateRequirement: document.querySelector('#certificate-requirement')?.value,
        description: document.querySelector('#course-description')?.value.trim(),
      };

      try {
        const response = await fetch('/api/courses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });

        const result = await response.json();

        if (!response.ok) {
          messageContainer.textContent = result.error || 'Unable to create course.';
          messageContainer.style.color = '#d32f2f';
          return;
        }

        messageContainer.textContent = 'Course created successfully. A notification email was sent.';
        messageContainer.style.color = '#1e7e34';
        adminForm.reset();
      } catch (error) {
        messageContainer.textContent = 'Server error creating the course.';
        messageContainer.style.color = '#d32f2f';
        console.error(error);
      }
    });
  }

  loadPaymentRecords();
});
