const STORAGE_KEY = "daymark-data";

const welcome = document.querySelector("#welcome");
const app = document.querySelector("#app");
const menu = document.querySelector("#menu");
const menuButton = document.querySelector("#menu-button");

let data = loadData();
let currentFilter = "all";
let visibleMonth = new Date();
let selectedDate = dateKey(new Date());

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        academics: parsed.academics || [],
        workouts: parsed.workouts || [],
        food: parsed.food || []
      };
    }
  } catch (error) {
    console.log("Could not load saved data.");
  }

  return { academics: [], workouts: [], food: [] };
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function prettyDate(key) {
  return new Date(key + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

function newId() {
  return Date.now().toString() + Math.random().toString(16).slice(2);
}

function showPage(pageName) {
  document.querySelectorAll(".page").forEach(function (page) {
    page.hidden = page.id !== pageName + "-page";
  });
  menu.hidden = true;
  menuButton.setAttribute("aria-expanded", "false");
  window.scrollTo(0, 0);
}

function textElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderList(kind, listId, emptyId, detailsFunction, canComplete) {
  const list = document.querySelector(listId);
  const empty = document.querySelector(emptyId);
  list.innerHTML = "";

  const sorted = [...data[kind]].sort(function (a, b) {
    return b.date.localeCompare(a.date);
  });

  empty.hidden = sorted.length > 0;

  sorted.forEach(function (item) {
    const row = document.createElement("li");
    row.className = "entry-row";
    if (item.done) row.classList.add("is-done");

    if (canComplete) {
      const check = document.createElement("button");
      check.className = "check-button";
      check.type = "button";
      check.textContent = item.done ? "✓" : "";
      check.setAttribute("aria-label", item.done ? "Mark as not done" : "Mark as done");
      check.addEventListener("click", function () {
        item.done = !item.done;
        if (item.done) item.date = dateKey(new Date());
        saveData();
        renderAll();
      });
      row.append(check);
    }

    const main = document.createElement("div");
    main.className = "entry-main";
    main.append(textElement("span", "entry-title", item.name));
    main.append(textElement("span", "entry-meta", detailsFunction(item) + " · " + prettyDate(item.date)));
    row.append(main);

    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Delete " + item.name);
    remove.addEventListener("click", function () {
      data[kind] = data[kind].filter(function (savedItem) {
        return savedItem.id !== item.id;
      });
      saveData();
      renderAll();
    });
    row.append(remove);
    list.append(row);
  });
}

function renderAcademics() {
  const filtered = data.academics.filter(function (item) {
    if (currentFilter === "active") return !item.done;
    if (currentFilter === "done") return item.done;
    return true;
  });

  const original = data.academics;
  data.academics = filtered;
  renderList("academics", "#academic-list", "#academic-empty", function (item) {
    return item.subject || "Study task";
  }, true);
  data.academics = original;
}

function renderWorkouts() {
  const list = document.querySelector("#workout-list");
  const empty = document.querySelector("#workout-empty");
  list.innerHTML = "";

  const filtered = data.workouts.filter(function (item) {
    if (currentFilter === "active") return !item.done;
    if (currentFilter === "done") return item.done;
    return true;
  });

  empty.hidden = filtered.length > 0;

  filtered.forEach(function (item) {
    const row = document.createElement("li");
    row.className = "entry-row";
    if (item.done) row.classList.add("is-done");

    const check = document.createElement("button");
    check.className = "check-button";
    check.type = "button";
    check.textContent = item.done ? "✓" : "";
    check.setAttribute("aria-label", item.done ? "Mark as not done" : "Mark as done");
    check.addEventListener("click", function () {
      item.done = !item.done;
      if (item.done) item.date = dateKey(new Date());
      saveData();
      renderAll();
    });

    const main = document.createElement("div");
    main.className = "entry-main";
    main.append(textElement("span", "entry-title", item.name));
    main.append(textElement(
      "span",
      "entry-meta",
      item.sets + " sets × " + item.reps + " reps @ " + item.weight + " kg · " + prettyDate(item.date)
    ));

    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Delete " + item.name);
    remove.addEventListener("click", function () {
      data.workouts = data.workouts.filter(function (savedItem) {
        return savedItem.id !== item.id;
      });
      saveData();
      renderAll();
    });

    row.append(check, main, remove);
    list.append(row);
  });

  const completed = data.workouts.filter(function (item) { return item.done; });
  const volume = completed.reduce(function (sum, item) {
    return sum + item.sets * item.reps * item.weight;
  }, 0);
  const percent = data.workouts.length
    ? Math.round(completed.length / data.workouts.length * 100)
    : 0;

  document.querySelector("#exercise-count").textContent = data.workouts.length;
  document.querySelector("#completed-count").textContent = completed.length;
  document.querySelector("#volume-count").textContent = volume.toLocaleString() + " kg";
  document.querySelector("#progress-text").textContent = percent + "% complete";
  document.querySelector("#progress-bar").style.width = percent + "%";
}

function renderFood() {
  renderList("food", "#food-list", "#food-empty", function (item) {
    return item.mealType;
  }, false);
}

function activityForDate(key) {
  return {
    academics: data.academics.filter(function (item) {
      return item.date === key && item.done;
    }),
    workouts: data.workouts.filter(function (item) {
      return item.date === key && item.done;
    }),
    food: data.food.filter(function (item) {
      return item.date === key;
    })
  };
}

function renderCalendar() {
  const grid = document.querySelector("#calendar-grid");
  grid.innerHTML = "";

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  document.querySelector("#month-label").textContent =
    visibleMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const firstDay = new Date(year, month, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(year, month, 1 - mondayOffset);
  const today = dateKey(new Date());

  for (let i = 0; i < 42; i++) {
    const day = new Date(startDate);
    day.setDate(startDate.getDate() + i);
    const key = dateKey(day);
    const activity = activityForDate(key);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = day.getDate();

    if (day.getMonth() !== month) button.classList.add("outside");
    if (key === today) button.classList.add("today");
    if (key === selectedDate) button.classList.add("selected");

    const dots = document.createElement("span");
    dots.className = "day-dots";

    if (activity.academics.length) dots.append(textElement("i", "dot academic-dot", ""));
    if (activity.workouts.length) dots.append(textElement("i", "dot workout-dot", ""));
    if (activity.food.length) dots.append(textElement("i", "dot food-dot", ""));

    button.append(dots);
    button.addEventListener("click", function () {
      selectedDate = key;
      renderCalendar();
    });
    grid.append(button);
  }

  document.querySelector("#selected-date-label").textContent = prettyDate(selectedDate);

  const activity = activityForDate(selectedDate);
  const total = activity.academics.length + activity.workouts.length + activity.food.length;
  document.querySelector("#day-summary").textContent = total
    ? total + " item" + (total === 1 ? "" : "s") + " recorded."
    : "No activity recorded for this day yet.";

  const dayList = document.querySelector("#day-activity");
  dayList.innerHTML = "";

  activity.academics.forEach(function (item) {
    dayList.append(textElement("li", "", "Academics · " + item.name));
  });
  activity.workouts.forEach(function (item) {
    dayList.append(textElement("li", "", "Workout · " + item.name));
  });
  activity.food.forEach(function (item) {
    dayList.append(textElement("li", "", "Food · " + item.name));
  });
}

function renderHomeSummaries() {
  const academicDone = data.academics.filter(function (item) { return item.done; }).length;
  const workoutDone = data.workouts.filter(function (item) { return item.done; }).length;

  document.querySelector("#academic-summary").textContent =
    academicDone + " task" + (academicDone === 1 ? "" : "s") + " completed";
  document.querySelector("#workout-summary").textContent =
    workoutDone + " exercise" + (workoutDone === 1 ? "" : "s") + " completed";
  document.querySelector("#food-summary").textContent =
    data.food.length + " meal" + (data.food.length === 1 ? "" : "s") + " logged";
}

function renderAll() {
  renderAcademics();
  renderWorkouts();
  renderFood();
  renderCalendar();
  renderHomeSummaries();
}

document.querySelectorAll("[data-page]").forEach(function (button) {
  button.addEventListener("click", function () {
    showPage(button.dataset.page);
  });
});

document.querySelector("#home-link").addEventListener("click", function (event) {
  event.preventDefault();
  showPage("home");
});

menuButton.addEventListener("click", function () {
  menu.hidden = !menu.hidden;
  menuButton.setAttribute("aria-expanded", String(!menu.hidden));
});

document.querySelector("#skip-intro").addEventListener("click", openApp);

function openApp() {
  welcome.hidden = true;
  app.hidden = false;
}

setTimeout(openApp, 5000);

document.querySelector("#prev-month").addEventListener("click", function () {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});

document.querySelector("#next-month").addEventListener("click", function () {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});

document.querySelector("#academic-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const name = document.querySelector("#academic-input").value.trim();
  const subject = document.querySelector("#subject-input").value.trim();
  if (!name) return;

  data.academics.push({
    id: newId(),
    name: name,
    subject: subject,
    done: false,
    date: dateKey(new Date())
  });

  saveData();
  event.target.reset();
  renderAll();
});

document.querySelector("#workout-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const name = document.querySelector("#exercise-input").value.trim();
  if (!name) return;

  data.workouts.push({
    id: newId(),
    name: name,
    sets: Number(document.querySelector("#sets-input").value),
    reps: Number(document.querySelector("#reps-input").value),
    weight: Number(document.querySelector("#weight-input").value),
    done: false,
    date: dateKey(new Date())
  });

  saveData();
  event.target.reset();
  document.querySelector("#sets-input").value = 3;
  document.querySelector("#reps-input").value = 10;
  document.querySelector("#weight-input").value = 20;
  renderAll();
});

document.querySelector("#food-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const name = document.querySelector("#food-input").value.trim();
  if (!name) return;

  data.food.push({
    id: newId(),
    name: name,
    mealType: document.querySelector("#meal-type").value,
    date: dateKey(new Date())
  });

  saveData();
  event.target.reset();
  renderAll();
});

document.querySelectorAll(".filter").forEach(function (button) {
  button.addEventListener("click", function () {
    currentFilter = button.dataset.filter;
    document.querySelectorAll(".filter").forEach(function (filterButton) {
      filterButton.classList.toggle("active", filterButton === button);
    });
    renderAll();
  });
});

renderAll();
setTimeout(openApp, 5000);