document.addEventListener('DOMContentLoaded', function () {
  const apiBase = '/api/teacher';

  function setMessage(selector, text, isError) {
    const element = document.querySelector(selector);
    if (!element) {
      return;
    }

    element.textContent = text;
    element.classList.toggle('error', Boolean(isError));
  }

  async function requestJson(url, options) {
    const response = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options && options.headers ? options.headers : {}),
      },
    });
    const result = await response.json().catch(function () {
      return {};
    });

    if (!response.ok) {
      throw new Error(result.error || 'Request failed. Please try again.');
    }

    return result;
  }

  function renderList(selector, items, formatter) {
    const list = document.querySelector(selector);
    if (!list) {
      return;
    }

    list.innerHTML = '';
    items.forEach(function (item) {
      const li = document.createElement('li');
      li.textContent = formatter(item);
      list.appendChild(li);
    });
  }

  function formatDate(value) {
    if (!value) {
      return 'not scheduled';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString();
  }

  async function loadTeacherProfiles() {
    const table = document.getElementById('teacher-profiles-table');
    if (!table) {
      return;
    }

    table.querySelectorAll('[data-added-teacher]').forEach(function (row) {
      row.remove();
    });

    const teachers = await requestJson(`${apiBase}/profiles`);
    teachers.forEach(function (teacher) {
      const row = document.createElement('tr');
      row.setAttribute('data-added-teacher', 'true');
      [
        teacher.name,
        teacher.qualification || 'Registered Teacher',
        teacher.department,
        teacher.salary || 'Pending',
        teacher.email,
      ].forEach(function (value) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      });
      table.appendChild(row);
    });
  }

  async function loadCourses() {
    const courses = await requestJson(`${apiBase}/courses`);
    renderList('[data-teacher-course-list]', courses, function (course) {
      return `${course.title} - ${course.category} - starts ${formatDate(course.startDate)}`;
    });
  }

  async function loadResults() {
    const results = await requestJson(`${apiBase}/results`);
    renderList('[data-teacher-result-list]', results, function (result) {
      return `${result.student}: ${result.marks} marks`;
    });
  }

  async function loadSavedData() {
    try {
      await Promise.all([
        loadTeacherProfiles(),
        loadCourses(),
        loadResults(),
      ]);
    } catch (error) {
      console.error(error);
      setMessage('[data-teacher-course-message]', 'Start the backend to load stored teacher data.', true);
    }
  }

  const loginForm = document.getElementById('teacher-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      const email = document.getElementById('teacher-login-email').value.trim();
      const password = document.getElementById('teacher-login-password').value.trim();

      if (!email || !password) {
        setMessage('[data-teacher-login-message]', 'Please enter teacher email and password.', true);
        return;
      }

      try {
        await requestJson(`${apiBase}/login`, {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        localStorage.setItem('lmsLoggedIn', 'true');
        localStorage.setItem('lmsRole', 'teacher');
        document.body.classList.add('user-logged-in');
        setMessage('[data-teacher-login-message]', 'Teacher dashboard connected to backend.', false);
        loginForm.reset();
      } catch (error) {
        setMessage('[data-teacher-login-message]', error.message, true);
      }
    });
  }

  const registerForm = document.getElementById('teacher-register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const teacher = {
        name: document.getElementById('teacher-register-name').value.trim(),
        email: document.getElementById('teacher-register-email').value.trim().toLowerCase(),
        department: document.getElementById('teacher-register-department').value.trim(),
        password: document.getElementById('teacher-register-password').value.trim(),
      };

      if (!teacher.name || !teacher.email || !teacher.department || !teacher.password) {
        setMessage('[data-teacher-register-message]', 'Please fill all teacher registration fields.', true);
        return;
      }

      try {
        await requestJson(`${apiBase}/register`, {
          method: 'POST',
          body: JSON.stringify(teacher),
        });
        localStorage.setItem('lmsLoggedIn', 'true');
        localStorage.setItem('lmsRole', 'teacher');
        document.body.classList.add('user-logged-in');
        await loadTeacherProfiles();
        setMessage('[data-teacher-register-message]', 'Teacher registered and saved in backend.', false);
        registerForm.reset();
      } catch (error) {
        setMessage('[data-teacher-register-message]', error.message, true);
      }
    });
  }

  const courseForm = document.getElementById('teacher-course-form');
  if (courseForm) {
    courseForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const course = {
        title: document.getElementById('teacher-course-title').value.trim(),
        category: document.getElementById('teacher-course-category').value.trim(),
        teacher: document.getElementById('teacher-course-teacher').value.trim(),
        duration: document.getElementById('teacher-course-duration').value.trim(),
        startDate: document.getElementById('teacher-course-start').value,
        description: document.getElementById('teacher-course-description').value.trim(),
      };

      if (!course.title || !course.category || !course.teacher || !course.duration || !course.startDate) {
        setMessage('[data-teacher-course-message]', 'Please fill all required course fields.', true);
        return;
      }

      try {
        await requestJson(`${apiBase}/courses`, {
          method: 'POST',
          body: JSON.stringify(course),
        });
        await loadCourses();
        setMessage('[data-teacher-course-message]', 'Course created and saved in backend.', false);
        courseForm.reset();
      } catch (error) {
        setMessage('[data-teacher-course-message]', error.message, true);
      }
    });
  }

  async function saveMaterial(file, kind) {
    return requestJson(`${apiBase}/materials`, {
      method: 'POST',
      body: JSON.stringify({
        name: file.name,
        kind,
        size: file.size,
        mimeType: file.type,
      }),
    });
  }

  const materialForm = document.getElementById('teacher-material-form');
  if (materialForm) {
    materialForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      const file = document.getElementById('teacher-material-file').files[0];
      if (!file) {
        setMessage('[data-teacher-material-message]', 'Please choose a notes file.', true);
        return;
      }

      try {
        await saveMaterial(file, 'notes');
        setMessage('[data-teacher-material-message]', `Notes saved in backend: ${file.name}`, false);
        materialForm.reset();
      } catch (error) {
        setMessage('[data-teacher-material-message]', error.message, true);
      }
    });
  }

  const videoForm = document.getElementById('teacher-video-form');
  if (videoForm) {
    videoForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      const file = document.getElementById('teacher-video-file').files[0];
      if (!file) {
        setMessage('[data-teacher-video-message]', 'Please choose a video file.', true);
        return;
      }

      try {
        await saveMaterial(file, 'video');
        setMessage('[data-teacher-video-message]', `Video saved in backend: ${file.name}`, false);
        videoForm.reset();
      } catch (error) {
        setMessage('[data-teacher-video-message]', error.message, true);
      }
    });
  }

  document.querySelectorAll('.review-assignment').forEach(function (button) {
    button.addEventListener('click', function () {
      const row = button.closest('tr');
      const statusCell = row ? row.children[2] : null;
      if (statusCell) {
        statusCell.textContent = 'Reviewed';
      }
      button.textContent = 'Reviewed';
      button.disabled = true;
      setMessage('[data-teacher-assignment-message]', 'Assignment marked as reviewed.', false);
    });
  });

  const resultForm = document.getElementById('teacher-result-form');
  if (resultForm) {
    resultForm.addEventListener('submit', async function (event) {
      event.preventDefault();

      const result = {
        student: document.getElementById('teacher-result-student').value.trim(),
        marks: document.getElementById('teacher-result-marks').value.trim(),
      };

      if (!result.student || !result.marks) {
        setMessage('[data-teacher-result-message]', 'Please enter student name and marks.', true);
        return;
      }

      try {
        await requestJson(`${apiBase}/results`, {
          method: 'POST',
          body: JSON.stringify(result),
        });
        await loadResults();
        setMessage('[data-teacher-result-message]', 'Result published and saved in backend.', false);
        resultForm.reset();
      } catch (error) {
        setMessage('[data-teacher-result-message]', error.message, true);
      }
    });
  }

  loadSavedData();
});
