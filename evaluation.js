const API = (() => {
  const baseURL = "https://dummyjson.com/todos";

  function getPosts(limit = 10, skip = 0) {
    return fetch(`${baseURL}?limit=${limit}&skip=${skip}`)
      .then((response) => response.json())
      .then((data) => data.todos)
      .catch((error) => {
        console.error("Error fetching posts:", error);
        return [];
      });
  }

  function addPost(todoName) {
    return fetch(`${baseURL}/add`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        todo: todoName,
        completed: false,
        userId: 1,
      }),
    })
      .then((response) => response.json())
      .catch((error) => {
        console.error("Error adding post:", error);
        return null;
      });
  }

  function deletePost(id) {
    return fetch(`${baseURL}/${id}`, {
      method: "DELETE",
    })
      .then((response) => response.json())
      .catch((error) => {
        console.error("Error deleting post:", error);
        return null;
      });
  }

  function updateTaskStatus(id, completed) {
    return fetch(`${baseURL}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        completed: completed,
      }),
    })
      .then((response) => response.json())
      .catch((error) => {
        console.error("Error updating task status:", error);
        return null;
      });
  }

  function updateTaskName(id, todo) {
    return fetch(`${baseURL}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        todo: todo,
      }),
    })
      .then((response) => response.json())
      .catch((error) => {
        console.error("Error updating task name:", error);
        return null;
      });
  }

  return {
    getPosts,
    addPost,
    deletePost,
    updateTaskStatus,
    updateTaskName,
  };
})();

const Model = (() => {
  class Store {
    #items = [];
    #listener = () => {};

    get items() {
      return this.#items;
    }

    set items(newItems) {
      this.#items = newItems;
      this.#listener();
    }

    get pendingItems() {
      return this.#items.filter((item) => item.completed === false);
    }

    get completedItems() {
      return this.#items.filter((item) => item.completed === true);
    }

    addItem(newItem) {
      this.#items = [newItem, ...this.#items];
      this.#listener();
    }

    updateItem(updatedItem) {
      this.#items = this.#items.map((item) => {
        if (item.id === updatedItem.id) {
          return updatedItem;
        }
        return item;
      });
      this.#listener();
    }

    removeItem(id) {
      this.#items = this.#items.filter((item) => item.id !== id);
      this.#listener();
    }

    getItemById(id) {
      return this.#items.find((item) => item.id === id);
    }

    subscribe(callback) {
      this.#listener = callback;
    }
  }

  return { Store };
})();

const View = (() => {
  function createButton(symbol, className, action, id) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = symbol;
    button.className = className;
    button.dataset.action = action;
    button.dataset.id = id;
    return button;
  }

  function createTaskText(item, activeEditId) {
    if (item.id === activeEditId) {
      const input = document.createElement("input");
      input.type = "text";
      input.value = item.todo;
      input.className = "edit-input";
      input.dataset.editId = item.id;
      return input;
    }

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = item.todo;
    return text;
  }

  function createPendingRow(item, activeEditId) {
    const row = document.createElement("div");
    row.className = "task-row pending-task-row";
    row.dataset.id = item.id;

    const text = createTaskText(item, activeEditId);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = createButton(
      item.id === activeEditId ? "\u2713" : "\u270E",
      "edit-btn",
      item.id === activeEditId ? "save" : "edit",
      item.id
    );

    const deleteButton = createButton("\u2716", "delete-btn", "delete", item.id);
    const moveButton = createButton("\u2192", "move-btn", "toggle", item.id);

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);
    actions.appendChild(moveButton);

    row.appendChild(text);
    row.appendChild(actions);

    return row;
  }

  function createCompletedRow(item, activeEditId) {
    const row = document.createElement("div");
    row.className = "task-row completed-task-row";
    row.dataset.id = item.id;

    const moveBackButton = createButton("\u2190", "move-back-btn", "toggle", item.id);
    const text = createTaskText(item, activeEditId);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = createButton(
      item.id === activeEditId ? "\u2713" : "\u270E",
      "edit-btn",
      item.id === activeEditId ? "save" : "edit",
      item.id
    );

    const deleteButton = createButton("\u2716", "delete-btn", "delete", item.id);

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    row.appendChild(moveBackButton);
    row.appendChild(text);
    row.appendChild(actions);

    return row;
  }

  function render(pendingItems, completedItems, activeEditId) {
    const pendingContainer = document.getElementById("pending-tasks-container");
    const completedContainer = document.getElementById("completed-tasks-container");

    pendingContainer.replaceChildren();
    completedContainer.replaceChildren();

    const pendingRows = pendingItems.map((item) =>
      createPendingRow(item, activeEditId)
    );

    const completedRows = completedItems.map((item) =>
      createCompletedRow(item, activeEditId)
    );

    pendingContainer.append(...pendingRows);
    completedContainer.append(...completedRows);

    if (activeEditId !== null) {
      const currentInput = document.querySelector(
        `[data-edit-id="${activeEditId}"]`
      );

      if (currentInput) {
        currentInput.focus();
        currentInput.select();
      }
    }
  }

  return { render };
})();

const Controller = ((api, model, view) => {
  const store = new model.Store();

  let activeEditId = null;
  let nextId = Date.now();

  const storageKey = "task-items";

  function saveItems() {
    localStorage.setItem(storageKey, JSON.stringify(store.items));
  }

  function loadItems() {
    const savedValue = localStorage.getItem(storageKey);

    if (!savedValue) {
      return null;
    }

    try {
      return JSON.parse(savedValue);
    } catch (error) {
      console.error("Error parsing saved items:", error);
      return null;
    }
  }

  function renderScreen() {
    view.render(store.pendingItems, store.completedItems, activeEditId);
  }

  function getNextId() {
    nextId += 1;
    return nextId;
  }

  function loadInitialPosts() {
    const savedItems = loadItems();

    if (savedItems && Array.isArray(savedItems) && savedItems.length > 0) {
      store.items = savedItems;
      return;
    }

    api.getPosts().then((posts) => {
      store.items = posts;
    });
  }

  function createTask(taskText) {
    api.addPost(taskText).then((response) => {
      const newItem = {
        id: getNextId(),
        todo: taskText,
        completed: false,
        userId: response && response.userId ? response.userId : 1,
      };

      store.addItem(newItem);
    });
  }

  function beginEdit(id) {
    activeEditId = id;
    renderScreen();
  }

  function cancelEdit() {
    activeEditId = null;
    renderScreen();
  }

  function saveEditedTask(id) {
    const input = document.querySelector(`[data-edit-id="${id}"]`);
    const oldItem = store.getItemById(id);

    if (!input || !oldItem) {
      return;
    }

    const updatedText = input.value.trim();

    if (updatedText === "") {
      return;
    }

    activeEditId = null;

    api.updateTaskName(id, updatedText).then(() => {
      store.updateItem({
        ...oldItem,
        todo: updatedText,
      });
    });
  }

  function toggleTask(id) {
    const oldItem = store.getItemById(id);

    if (!oldItem) {
      return;
    }

    const updatedItem = {
      ...oldItem,
      completed: !oldItem.completed,
    };

    activeEditId = null;

    api.updateTaskStatus(id, updatedItem.completed).then(() => {
      store.updateItem(updatedItem);
    });
  }

  function deleteTask(id) {
    activeEditId = null;

    api.deletePost(id).then(() => {
      store.removeItem(id);
    });
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    const input = document.getElementById("task-input");
    const value = input.value.trim();

    if (value === "") {
      return;
    }

    createTask(value);
    input.value = "";
  }

  function handleContainerClick(event) {
    const button = event.target.closest("[data-action]");

    if (!button) {
      return;
    }

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    if (action === "edit") {
      beginEdit(id);
      return;
    }

    if (action === "save") {
      saveEditedTask(id);
      return;
    }

    if (action === "toggle") {
      toggleTask(id);
      return;
    }

    if (action === "delete") {
      deleteTask(id);
    }
  }

  function handleContainerKeydown(event) {
    const input = event.target.closest(".edit-input");

    if (!input) {
      return;
    }

    const id = Number(input.dataset.editId);

    if (event.key === "Enter") {
      saveEditedTask(id);
    }

    if (event.key === "Escape") {
      cancelEdit();
    }
  }

  function bindEvents() {
    const form = document.getElementById("task-form");
    const pendingContainer = document.getElementById("pending-tasks-container");
    const completedContainer = document.getElementById("completed-tasks-container");

    form.addEventListener("submit", handleFormSubmit);

    pendingContainer.addEventListener("click", handleContainerClick);
    completedContainer.addEventListener("click", handleContainerClick);

    pendingContainer.addEventListener("keydown", handleContainerKeydown);
    completedContainer.addEventListener("keydown", handleContainerKeydown);
  }

  function init() {
    store.subscribe(() => {
      renderScreen();
      saveItems();
    });

    bindEvents();
    loadInitialPosts();
  }

  return { init };
})(API, Model, View);

Controller.init();