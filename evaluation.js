const API = (() => {
  const baseURL = "https://dummyjson.com/todos";

  let completedTasks = [];
  let pendingTasks = [];

  function getTasks(limit = 10, skip = 0) {
    return fetch(`${baseURL}?limit=${limit}&skip=${skip}`)
      .then((res) => res.json())
      .then((data) => {
        completedTasks = data.todos.filter((task) => task.completed);
        pendingTasks = data.todos.filter((task) => !task.completed);

        return {
          completedTasks,
          pendingTasks,
        };
      });
  }

  function addTask(name) {
    return fetch("https://dummyjson.com/todos/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        todo: name,
        completed: false,
        userId: 5,
      }),
    })
      .then((res) => res.json())
      .then((result) => {
        pendingTasks.push(result);

        return {
          completedTasks,
          pendingTasks,
        };
      });
  }

   function updateTaskStatus(id, completed) {
    return fetch(`${baseURL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        completed: completed,
      }),
    })
      .then((res) => res.json())
      .then((result) => {
        completedTasks = completedTasks.filter((task) => task.id !== id);
        pendingTasks = pendingTasks.filter((task) => task.id !== id);

        if (result.completed) {
          completedTasks.push(result);
        } else {
          pendingTasks.push(result);
        }

        return {
          completedTasks,
          pendingTasks,
        };
      });
  }

  function updateTaskName(id, todo) {
    return fetch(`${baseURL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        todo: todo,
      }),
    })
      .then((res) => res.json())
      .then((result) => {
        completedTasks = completedTasks.filter((task) => task.id !== id);
        pendingTasks = pendingTasks.filter((task) => task.id !== id);

        if (result.completed) {
          completedTasks.push(result);
        } else {
          pendingTasks.push(result);
        }

        return {
          completedTasks,
          pendingTasks,
        };
      });
  }

    function deleteTask(id) {
      return fetch(`https://dummyjson.com/todos/${id}`, {
        method: "DELETE",
      })
        .then((res) => res.json())
        .then((result) => {
          completedTasks = completedTasks.filter((task) => task.id !== id);
          pendingTasks = pendingTasks.filter((task) => task.id !== id);

          return {
            completedTasks,
            pendingTasks,
          };
        });
    }

  return {
    getTasks,
    addTask,
    updateTaskStatus,
    updateTaskName,
    deleteTask,
  };
})();

// API.getTasks().then((data) => {
//   console.log("after getTasks:", data);

//   API.addTask("Learn JavaScript module pattern").then((updatedData) => {
//     console.log("after addTask:", updatedData);
//   });
// });

// API.updateTaskStatus(1, true).then((updatedData) => {
//   console.log("after updateTaskStatus:", updatedData);
// });


const Model = (() => {
  class State {
    #pendingPosts = [];
    #completedPosts = [];
    #onChange = () => {};

    get pendingPosts() {
      return this.#pendingPosts;
    }

    get completedPosts() {
      return this.#completedPosts;
    }
    set pendingPosts(newPendingPosts) {
      this.#pendingPosts = newPendingPosts;
      this.#onChange();
    }

    set completedPosts(newCompletedPosts) {
      this.#completedPosts = newCompletedPosts;
      this.#onChange();
    }

    subscribe(cb) {
      this.#onChange = cb;
    }
  }
  return { State };
})();

const View = (() => {
  function createButton(symbol, className) {
    const button = document.createElement("button");
    button.className = className;
    button.textContent = symbol;
    return button;
  }

  function createPendingTaskRow(post) {
    const row = document.createElement("div");
    row.className = "task-row pending-task-row";
    row.dataset.id = post.id;

    const taskText = document.createElement("span");
    taskText.className = "task-text";
    taskText.textContent = post.todo;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = createButton("\u270E", "edit-btn");
    const deleteButton = createButton("\u2716", "delete-btn");
    const moveButton = createButton("\u2192", "move-btn");

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);
    actions.appendChild(moveButton);

    row.appendChild(taskText);
    row.appendChild(actions);

    return row;
  }

  function createCompletedTaskRow(post) {
    const row = document.createElement("div");
    row.className = "task-row completed-task-row";
    row.dataset.id = post.id;

    const moveBackButton = createButton("\u2190", "move-back-btn");

    const taskText = document.createElement("span");
    taskText.className = "task-text";
    taskText.textContent = post.todo;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = createButton("\u270E", "edit-btn");
    const deleteButton = createButton("\u2716", "delete-btn");

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    row.appendChild(moveBackButton);
    row.appendChild(taskText);
    row.appendChild(actions);

    return row;
  }

  function render(state) {
    const pendingList = document.getElementById("pending-tasks-container");
    const completedList = document.getElementById("completed-tasks-container");

    pendingList.replaceChildren();
    completedList.replaceChildren();

    state.pendingPosts.forEach((post) => {
      const taskRow = createPendingTaskRow(post);
      pendingList.appendChild(taskRow);
    });

    state.completedPosts.forEach((post) => {
      const taskRow = createCompletedTaskRow(post);
      completedList.appendChild(taskRow);
    });
  }

  return { render };
})();

const Controller = (( model, api, view) => {
  const state = new model.State();
  function fetchAndRender() {
      api.getTasks().then((data) => {
      state.pendingPosts = data.pendingTasks;
      state.completedPosts = data.completedTasks;
      view.render(state);
    });
  }

  function init() {
    fetchAndRender();
  }

  return {
    init,
  };
})( Model, API, View);

Controller.init();