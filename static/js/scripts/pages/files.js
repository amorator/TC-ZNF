// Files Page - Modular Version
// Основной файл страницы файлов, использующий модули

// Initialize context menu for files page
function initFilesContextMenu() {
  try {
    const table = document.getElementById("maintable");
    if (!table) {
      setTimeout(function() {
        initFilesContextMenu();
      }, 200);
      return;
    }

    // Get table permissions
    const canManage = table.getAttribute("data-can-manage") === "1";
    const canAdd = table.getAttribute("data-can-add") === "1";
    const canMarkView = table.getAttribute("data-can-mark-view") === "1";
    const canNotes = table.getAttribute("data-can-notes") === "1";
    // Orders embed: disable move action
    const qs = new URLSearchParams(location.search || "");
    const disableMove = qs.get('no_move') === '1' || qs.get('embed') === '1';

    // Initialize unified context menu
    if (window.contextMenu && window.contextMenu.init) {
      window.contextMenu.init({
        page: "files",
        canManage: canManage,
        canAdd: canAdd,
        canMarkView: canMarkView,
        canNotes: canNotes,
        disableMove: disableMove,
      });
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "initFilesContextMenu");
  }
}

// Setup double-click handlers for table rows
function setupDoubleClickHandlers() {
  try {
    const tableRows = document.querySelectorAll(
      "#maintable tbody tr.table__body_row"
    );

    tableRows.forEach((row) => {
      // Remove existing double-click listeners to avoid duplicates
      row.removeEventListener("dblclick", handleDoubleClick);
      // Add new double-click listener
      row.addEventListener("dblclick", handleDoubleClick);
    });
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupDoubleClickHandlers");
  }
}

// Handle double-click on file row
function handleDoubleClick(event) {
  try {
    const url = this.getAttribute("data-url");

    if (url) {
      // Check if it's a media file that should open in modal
      const isMediaFile = isMediaFileUrl(url) || isMediaFileRow(this);

      if (isMediaFile) {
        openMediaFile(url);
      } else {
        // For non-media files, open in new tab
        window.open(url, "_blank");
      }
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "handleDoubleClick");
  }
}

// Check if URL is a media file
function isMediaFileUrl(url) {
  if (!url) return false;

  // First try to check by URL extension (for direct file URLs)
  const mediaExtensions = [
    ".m4a",
    ".mp3",
    ".wav",
    ".mp4",
    ".avi",
    ".mov",
    ".mkv",
    ".webm",
  ];
  const lowerUrl = url.toLowerCase();

  const urlResult = mediaExtensions.some((ext) => lowerUrl.includes(ext));
  if (urlResult) {
    return urlResult;
  }

  // If URL doesn't contain extension, check by media_type in the row
  // This is a fallback for URLs like /files/file/24
  return false; // We'll implement this in the calling function
}

// Check if a table row contains a media file
function isMediaFileRow(row) {
  if (!row) return false;

  try {
    // Look for media_type in the row's second cell (index 1)
    const cells = row.querySelectorAll("td.table__body_item");
    if (cells.length > 1) {
      const mediaTypeCell = cells[1]; // Second cell contains media_type
      const mediaTypeText = mediaTypeCell.textContent.trim();

      // Check if it's a media type
      const mediaTypes = ["audio", "video", "Audio", "Video", "Аудио", "Видео"];
      const isMedia = mediaTypes.some((type) => mediaTypeText.includes(type));

      return isMedia;
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "isMediaFileRow");
  }

  return false;
}

// When embedded, stop playback if parent modal asks to close media
(function setupEmbedStopListener(){
  try {
    if (window.top && window.top !== window) {
      window.addEventListener('message', function(ev){
        try {
          var data = ev && ev.data;
          if (!data || typeof data !== 'object') return;
          if (data.type === 'files:stop') {
            if (typeof window.stopAllMedia === 'function') {
              window.stopAllMedia();
            } else {
              try {
                var v = document.getElementById('player-video');
                if (v && v.pause) v.pause();
              } catch(_) {}
              try {
                var a = document.getElementById('player-audio');
                if (a && a.pause) a.pause();
              } catch(_) {}
            }
          }
        } catch(_) {}
      }, false);
    }
  } catch(_) {}
})();

// Open media file in modal player
function openMediaFile(url) {
  try {
    // Stop any existing media
    if (window.stopAllMedia) {
      window.stopAllMedia();
    }

    // Initialize media state
    if (!window.__mediaOpenState) {
      window.__mediaOpenState = { opening: false };
    }

    // Prevent multiple simultaneous opens
    if (window.__mediaOpenState.opening) return;
    window.__mediaOpenState.opening = true;

    const isAudio = url.toLowerCase().endsWith(".m4a");

    if (isAudio) {
      openAudioFile(url);
    } else {
      openVideoFile(url);
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "openMediaFile");
  }
}

// Open audio file in modal
function openAudioFile(url) {
  try {
    const audio = document.getElementById("player-audio");
    if (!audio) return;

    // Stop video player
    const video = document.getElementById("player-video");
    if (video) {
      try {
        video.pause && video.pause();
        video.onerror = null;
        video.removeAttribute("src");
      } catch (err) {
        window.ErrorHandler.handleError(err, "openAudioFile");
      }
    }

    // Configure audio player
    audio.muted = false;
    audio.volume = 1;
    audio.src = url;
    audio.currentTime = 0;

    // Set up event handlers
    audio.onerror = function onAudioErr() {
      try {
        audio.onerror = null;
        if (window.popupClose) {
          window.popupClose("popup-audio");
        }
        window.__mediaOpenState.opening = false;
      } catch (err) {
        window.ErrorHandler.handleError(err, "openAudioFile");
      }
    };

    audio.onloadeddata = function () {
      try {
        window.__mediaOpenState.opening = false;
      } catch (err) {
        window.ErrorHandler.handleError(err, "openAudioFile");
      }
    };

    // Open audio modal
    if (window.popupToggle) {
      window.popupToggle("popup-audio");
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "openAudioFile");
  }
}

// Open video file in modal
function openVideoFile(url) {
  try {
    const player = document.getElementById("player-video");
    if (!player) return;

    // Stop audio player
    const audio = document.getElementById("player-audio");
    if (audio) {
      try {
        audio.pause && audio.pause();
        audio.onerror = null;
        audio.removeAttribute("src");
      } catch (err) {
        window.ErrorHandler.handleError(err, "openVideoFile");
      }
    }

    // Configure video player
    player.muted = false;
    player.volume = 1;
    player.src = url;
    player.currentTime = 0;

    // Set up event handlers
    player.onerror = function onVideoErr() {
      try {
        player.onerror = null;
        if (window.popupClose) {
          window.popupClose("popup-view");
        }
        window.__mediaOpenState.opening = false;
      } catch (err) {
        window.ErrorHandler.handleError(err, "openVideoFile");
      }
    };

    player.onloadeddata = function () {
      try {
        window.__mediaOpenState.opening = false;
      } catch (err) {
        window.ErrorHandler.handleError(err, "openVideoFile");
      }
    };

    // Open video modal
    if (window.popupToggle) {
      window.popupToggle("popup-view");
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "openVideoFile");
  }
}

// Инициализация страницы
function initFilesPage() {
  try {
    // Initialize context menu for files page
    initFilesContextMenu();
    
    // ИСПРАВЛЕНО: Переинициализируем контекстное меню после небольшой задержки,
    // чтобы убедиться, что таблица загружена (особенно важно для iframe в embed режиме)
    setTimeout(function() {
      try {
        const table = document.getElementById("maintable");
        if (table && table.tBodies && table.tBodies[0] && table.tBodies[0].querySelectorAll("tr.table__body_row").length > 0) {
          // Таблица загружена, переинициализируем контекстное меню
          if (window.reinitializeContextMenu) {
            window.reinitializeContextMenu();
          } else if (window.contextMenu && window.contextMenu.init) {
            // Переинициализируем через init
            const canManage = table.getAttribute("data-can-manage") === "1";
            const canAdd = table.getAttribute("data-can-add") === "1";
            const canMarkView = table.getAttribute("data-can-mark-view") === "1";
            const canNotes = table.getAttribute("data-can-notes") === "1";
            const qs = new URLSearchParams(location.search || "");
            const disableMove = qs.get('no_move') === '1' || qs.get('embed') === '1';
            
            window.contextMenu.init({
              page: "files",
              canManage: canManage,
              canAdd: canAdd,
              canMarkView: canMarkView,
              canNotes: canNotes,
              disableMove: disableMove,
            });
          }
        }
      } catch(err) {
        window.ErrorHandler && window.ErrorHandler.handleError(err, "initFilesPage delayed reinit");
      }
    }, 500);

    // Setup file upload forms
    setupFileUploadForms();

    // Setup file management
    setupFileManagement();

    // Setup form validation
    setupFormValidation();

    // Setup background progress
    setupBackgroundProgress();

    // Always set up URL-param-based search
    setupFilesSearch();
    setupFilesSearchClearButton();

    // If URL contains q, load search results immediately and skip normal pagination init
    const initialQ = getFilesSearch();
    if (initialQ) {
      filesDoFilter(initialQ, 1);
    } else {
      // Setup pagination click handler
      setupFilesPaginationClickHandler();
      // Initialize files pagination data on first load (when not searching)
      initFilesPagination();
    }

    // Restore toasts from storage
    if (
      window.FilesUploadProgress &&
      window.FilesUploadProgress.restoreToastsFromStorage
    ) {
      window.FilesUploadProgress.restoreToastsFromStorage();
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "initFilesPage");
  }
}

// Initialize files pagination from server (/files/page)
function initFilesPagination() {
  try {
    const input = document.getElementById('searchinp');
    const q = input && typeof input.value === 'string' ? input.value.trim() : '';
    if (q) return; // search module manages its own pagination

    const pager = document.getElementById('files-pagination');
    const table = document.getElementById('maintable');
    if (!pager || !table) return;

    // Ensure pager auto-recovers if cleared by other scripts
    try {
      if (!pager.__recoveryObserverAttached) {
        const recoveryObserver = new MutationObserver(function () {
          try {
            const htmlLen = (pager.innerHTML || '').trim().length;
            if (htmlLen === 0 && window.__filesPagerState) {
              const st = window.__filesPagerState;
              renderFilesPaginationControls(pager, st.total, st.page, st.pageSize);
              setupFilesPaginationClickHandler();
            }
          } catch (_) {}
        });
        recoveryObserver.observe(pager, { childList: true, subtree: true });
        pager.__recoveryObserverAttached = true;
      }
    } catch (_) {}

    const url = new URL(window.location);
    const catId = (window.current_category_id != null) ? window.current_category_id : (url.searchParams.get('cat_id'));
    const subId = (window.current_subcategory_id != null) ? window.current_subcategory_id : (url.searchParams.get('sub_id'));
    if (!catId || !subId) return;

    // Restore last page from localStorage if available
    let page = parseInt(url.searchParams.get('page') || '1', 10) || 1;
    try {
      const key = `files:lastPage:${catId}:${subId}`;
      const saved = parseInt(localStorage.getItem(key) || '0', 10) || 0;
      if (saved > 0) page = saved;
    } catch(_) {}
    fetchFilesPage(page, { catId, subId });
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError(err, 'initFilesPagination');
  }
}

// Fetch a page of files and render table + pagination
function fetchFilesPage(page, ids) {
  try {
    const table = document.getElementById('maintable');
    const pager = document.getElementById('files-pagination');
    if (!table || !pager) return;

    // Use backend JSON pagination endpoint
    const url = new URL('/files/page', window.location.origin);
    const pageSize = 10;
    const catId = (ids && ids.catId) || document.body.getAttribute('data-current-category-id') || window.current_category_id;
    const subId = (ids && ids.subId) || document.body.getAttribute('data-current-subcategory-id') || window.current_subcategory_id;
    if (!catId || !subId) return;

    url.searchParams.set('cat_id', String(catId));
    url.searchParams.set('sub_id', String(subId));
    url.searchParams.set('page', String(page || 1));
    url.searchParams.set('page_size', String(pageSize));
    url.searchParams.set('_t', Date.now());

    fetch(url.toString(), {
      method: 'GET',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        Accept: 'application/json',
      },
      credentials: 'include',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        return response.json();
      })
      .then((data) => {
        const tbody = table.tBodies && table.tBodies[0];
        if (tbody && typeof data.html === 'string') {
          const searchRow = tbody.querySelector('#search');
          const searchHTML = searchRow ? searchRow.outerHTML : '';
          tbody.innerHTML = searchHTML + data.html;
        }
        const total = data.total || 0;
        const pageNum = data.page || 1;
        const ps = data.page_size || pageSize;
        // Persist current page for this cat/sub
        try {
          const key = `files:lastPage:${catId}:${subId}`;
          localStorage.setItem(key, String(pageNum));
        } catch(_) {}
        renderFilesPaginationControls(pager, total, pageNum, ps);
        // Save last known pager state for recovery
        window.__filesPagerState = { total: total, page: pageNum, pageSize: ps };

        // Update URL page param (keep current path and other params)
        const cur = new URL(window.location);
        cur.searchParams.set('page', String(data.page || 1));
        cur.searchParams.set('page_size', String(ps));
        
        // Update window variables and body attributes with current category IDs
        // Prefer values from data attributes (set by server template) over URL params
        // because URL params may not exist when using did/sdid navigation
        try {
          const bodyCatId = document.body.getAttribute('data-current-category-id');
          const bodySubId = document.body.getAttribute('data-current-subcategory-id');
          if (bodyCatId && bodySubId) {
            window.current_category_id = parseInt(bodyCatId, 10);
            window.current_subcategory_id = parseInt(bodySubId, 10);
          } else {
            // Fallback to URL params if body attributes not set
            const urlCatId = cur.searchParams.get('cat_id');
            const urlSubId = cur.searchParams.get('sub_id');
            if (urlCatId && urlSubId) {
              window.current_category_id = parseInt(urlCatId, 10);
              window.current_subcategory_id = parseInt(urlSubId, 10);
              if (document.body) {
                document.body.setAttribute('data-current-category-id', String(window.current_category_id));
                document.body.setAttribute('data-current-subcategory-id', String(window.current_subcategory_id));
              }
            }
          }
          // Ensure body attributes are always set if we have values
          if (window.current_category_id && window.current_subcategory_id && document.body) {
            document.body.setAttribute('data-current-category-id', String(window.current_category_id));
            document.body.setAttribute('data-current-subcategory-id', String(window.current_subcategory_id));
          }
        } catch(_) {}
        window.history.pushState({}, '', cur.pathname + cur.search);

        // Rebind handlers
        setupFilesPaginationClickHandler();
        // ИСПРАВЛЕНО: Переинициализируем контекстное меню после обновления таблицы
        setTimeout(function() {
          reinitializeContextMenu();
        }, 100);
        if (window.rebindFilesTable) window.rebindFilesTable();
      })
      .catch((err) => {
        window.ErrorHandler && window.ErrorHandler.handleError(err, 'fetchFilesPage');
      });
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError(err, 'fetchFilesPage');
  }
}

// Render pagination controls for files (non-search)
function renderFilesPaginationControls(pagerEl, total, currentPage, pageSize) {
  try {
    if (!pagerEl) return;
    const totalPages = Math.max(1, Math.ceil((total || 0) / (pageSize || 10)));
  const cp = Math.min(Math.max(1, currentPage || 1), totalPages);

  const btn = (text, pageNum, disabled, active = false) =>
    `<li class="page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}">` +
    `<a class="page-link" href="#" data-page="${pageNum}">${text}</a>` +
    `</li>`;

  const items = [];
  items.push(btn('⏮', 1, cp === 1));
  items.push(btn('‹', Math.max(1, cp - 1), cp === 1));

  // Always show page 1
  items.push(btn('1', 1, false, cp === 1));

  // Calculate window around current page (excluding first and last)
  const windowSize = 3; // show up to 3 pages around current
  let start = Math.max(2, cp - 1);
  let end = Math.min(totalPages - 1, cp + 1);

  // Ensure at least windowSize pages in the middle when possible
  while ((end - start + 1) < windowSize && start > 2) start--;
  while ((end - start + 1) < windowSize && end < totalPages - 1) end++;

  // Ellipsis after first if needed
  if (start > 2) {
    items.push('<li class="page-item disabled"><span class="page-link">…</span></li>');
  }

  for (let i = start; i <= end; i++) {
    items.push(btn(String(i), i, false, i === cp));
  }

  // Ellipsis before last if needed
  if (end < totalPages - 1) {
    items.push('<li class="page-item disabled"><span class="page-link">…</span></li>');
  }

  // Always show last page if more than one page
  if (totalPages > 1) {
    items.push(btn(String(totalPages), totalPages, false, cp === totalPages));
  }

  items.push(btn('›', Math.min(totalPages, cp + 1), cp === totalPages));
  items.push(btn('⏭', totalPages, cp === totalPages));

    pagerEl.innerHTML = `<nav><ul class=\"pagination mb-0\">${items.join('')}</ul></nav>`;
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError(err, 'renderFilesPaginationControls');
  }
}

function setupFileUploadForms() {
  try {
    const uploadForms = document.querySelectorAll("form[data-upload-form]");
    uploadForms.forEach((form) => {
      form.addEventListener("submit", function (e) {
        e.preventDefault();

        if (
          window.FilesFormValidation &&
          window.FilesFormValidation.validateFileUpload
        ) {
          if (!window.FilesFormValidation.validateFileUpload(form)) {
            return;
          }
        }

        if (
          window.FilesManagement &&
          window.FilesManagement.startUploadWithProgress
        ) {
          window.FilesManagement.startUploadWithProgress(form);
        }
      });
    });
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupFileUploadForms");
  }
}

function setupFileManagement() {
  try {
    // Setup category selection for file moves
    const categorySelects = document.querySelectorAll(
      'select[name="category_id"]'
    );
    categorySelects.forEach((select) => {
      select.addEventListener("change", function () {
        const subSelect = this.closest("form").querySelector(
          'select[name="subcategory_id"]'
        );
        if (
          subSelect &&
          window.FilesManagement &&
          window.FilesManagement.updateMoveSubcategories
        ) {
          window.FilesManagement.updateMoveSubcategories(this.value, subSelect);
        }
      });
    });

    // Setup file input change handler to auto-fill name field and handle multiple files
    const fileInput = document.getElementById("file");
    const nameInput = document.getElementById("add-name");
    const nameLabel = nameInput ? nameInput.closest(".form-control")?.querySelector("label") : null;
    
    function updateNameFieldForMultipleFiles() {
      if (!fileInput || !nameInput) return;
      
      const files = fileInput.files;
      const fileCount = files ? files.length : 0;
      
      if (fileCount > 1) {
        // Multiple files: disable name field and show message
        nameInput.disabled = true;
        nameInput.placeholder = "При множественной загрузке используются реальные имена файлов";
        if (nameLabel) {
          nameLabel.style.opacity = "0.6";
        }
        
        // Show or update message about real names
        let messageEl = document.getElementById("multiple-files-message");
        if (!messageEl) {
          messageEl = document.createElement("small");
          messageEl.id = "multiple-files-message";
          messageEl.className = "form-text text-muted d-block mt-1";
          nameInput.closest(".form-control")?.appendChild(messageEl);
        }
        messageEl.textContent = `Выбрано ${fileCount} файлов. Будут использованы реальные имена файлов.`;
      } else if (fileCount === 1) {
        // Single file: enable name field and auto-fill
        nameInput.disabled = false;
        nameInput.placeholder = "Имя файла...";
        if (nameLabel) {
          nameLabel.style.opacity = "1";
        }
        
        // Remove message about real names
        const messageEl = document.getElementById("multiple-files-message");
        if (messageEl) {
          messageEl.remove();
        }
        
        // Auto-fill if name field is empty
        if (!nameInput.value.trim()) {
          const fileName = files[0].name;
          const nameWithoutExt = fileName.replace(/\.[^/.]+$/, "");
          nameInput.value = nameWithoutExt;
        }
      } else {
        // No files: enable and clear
        nameInput.disabled = false;
        nameInput.placeholder = "Имя файла...";
        if (nameLabel) {
          nameLabel.style.opacity = "1";
        }
        
        // Remove message about real names
        const messageEl = document.getElementById("multiple-files-message");
        if (messageEl) {
          messageEl.remove();
        }
      }
    }
    
    if (fileInput) {
      fileInput.addEventListener("change", updateNameFieldForMultipleFiles);
      // Also call on page load if files are already selected (e.g., after modal reopen)
      updateNameFieldForMultipleFiles();
    }
    
    // Reset form state when modal opens
    const addModal = document.getElementById("popup-add");
    if (addModal) {
      // Use MutationObserver to detect when modal is shown
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === "attributes" && mutation.attributeName === "class") {
            const isVisible = addModal.classList.contains("active") || 
                             addModal.style.display === "block" ||
                             getComputedStyle(addModal).display !== "none";
            if (isVisible && !addModal.dataset.setup) {
              // Reset form state
              if (fileInput) {
                fileInput.value = "";
              }
              if (nameInput) {
                nameInput.value = "";
                nameInput.disabled = false;
                nameInput.placeholder = "Имя файла...";
              }
              if (nameLabel) {
                nameLabel.style.opacity = "1";
              }
              // Remove message about real names
              const messageEl = document.getElementById("multiple-files-message");
              if (messageEl) {
                messageEl.remove();
              }
              // Hide progress
              const progressContainer = document.getElementById("upload-progress");
              if (progressContainer) {
                progressContainer.classList.add("d-none");
                const progressBar = progressContainer.querySelector(".progress-bar");
                if (progressBar) {
                  progressBar.style.width = "0%";
                  progressBar.setAttribute("aria-valuenow", 0);
                }
              }
              // Call update function to set initial state
              updateNameFieldForMultipleFiles();
              addModal.dataset.setup = "true";
            } else if (!isVisible) {
              addModal.dataset.setup = "false";
            }
          }
        });
      });
      
      observer.observe(addModal, {
        attributes: true,
        attributeFilter: ["class", "style"]
      });
      
      // Also listen for click on open buttons
      document.addEventListener("click", (e) => {
        if (e.target.closest('[data-action="files-upload"]') || 
            e.target.closest('[data-testid="files-upload"]') ||
            (e.target.closest("#filesUploadBtn"))) {
          setTimeout(() => {
            updateNameFieldForMultipleFiles();
          }, 100);
        }
      });
    }

    // Setup file actions
    const fileActions = document.querySelectorAll("[data-file-action]");
    fileActions.forEach((action) => {
      action.addEventListener("click", function () {
        const actionType = this.getAttribute("data-file-action");
        const fileId = this.getAttribute("data-file-id");
        handleFileAction(actionType, fileId);
      });
    });

    // Setup double-click to open files
    setupDoubleClickHandlers();
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupFileManagement");
  }
}

function setupFormValidation() {
  try {
    const forms = document.querySelectorAll("form");
    forms.forEach((form) => {
      form.addEventListener("submit", function (e) {
        if (
          window.FilesFormValidation &&
          window.FilesFormValidation.validateForm
        ) {
          if (!window.FilesFormValidation.validateForm(this)) {
            e.preventDefault();
            return false;
          }
        }
      });
    });
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupFileUploadForms");
  }
}

function setupBackgroundProgress() {
  try {
    // Setup background progress monitoring with Background Activity Manager
    if (
      window.FilesBackgroundProgress &&
      window.FilesBackgroundProgress.updateBackgroundProgress
    ) {
      if (window.BackgroundActivityManager) {
        window.BackgroundActivityManager.register("files-background-progress", {
          start: () => {
            if (
              window.FilesBackgroundProgress &&
              window.FilesBackgroundProgress.updateBackgroundProgress
            ) {
              window.FilesBackgroundProgress.updateBackgroundProgress();
            }
          },
          stop: () => {
            // No specific stop action needed
          },
          interval: 5000,
          autoStart: true,
        });
      } else {
        // Fallback to direct interval
        setInterval(() => {
          window.FilesBackgroundProgress.updateBackgroundProgress();
        }, 5000);
      }
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupFileUploadForms");
  }
}

function handleFileAction(actionType, fileId) {
  try {
    switch (actionType) {
      case "download":
        downloadFile(fileId);
        break;
      case "delete":
        deleteFile(fileId);
        break;
      case "move":
        moveFile(fileId);
        break;
      case "rename":
        renameFile(fileId);
        break;
      default:
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupFileUploadForms");
  }
}

function downloadFile(fileId) {
  try {
    window.location.href = `/api/files/${fileId}/download`;
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupFileUploadForms");
  }
}


function moveFile(fileId) {
  try {
    const newCategory = prompt("Введите ID новой категории:");
    if (newCategory) {
      fetch(`/files/move/${fileId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Client-Id": window.__filesClientId || "unknown",
        },
        body: JSON.stringify({ category_id: newCategory }),
      })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok || data.status !== "success") {
            throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
          }
          if (window.showToast) {
            window.showToast("Файл перемещен", "success");
          }
          return data;
        })
        .catch((err) => {
          window.ErrorHandler.handleError(err, "moveFile");
        });
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "moveFile");
  }
}

function renameFile(fileId) {
  try {
    const newName = prompt("Введите новое имя файла:");
    if (newName) {
      fetch(`/files/edit/${fileId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
          "X-Client-Id": window.__filesClientId || "unknown",
        },
        body: JSON.stringify({ display_name: newName }),
      })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok || data.status !== "success") {
            throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
          }
          if (window.showToast) {
            window.showToast("Файл переименован", "success");
          }
          return data;
        })
        .catch((err) => {
          window.ErrorHandler.handleError(err, "renameFile");
        });
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "renameFile");
  }
}

// Initialize page when DOM is ready
document.addEventListener("DOMContentLoaded", function () {
  
  try {
    initFilesPage();
    
    // Force apply media-info styles on initial page load
    if (window.FilesManagement && window.FilesManagement.enforceMediaInfoColumnLayout) {
      window.FilesManagement.enforceMediaInfoColumnLayout();
      // Also apply after a short delay to catch any late-rendered content
      setTimeout(() => {
        if (window.FilesManagement && window.FilesManagement.enforceMediaInfoColumnLayout) {
          window.FilesManagement.enforceMediaInfoColumnLayout();
        }
      }, 100);
    }
    
    // ИСПРАВЛЕНО: Добавляем MutationObserver для переинициализации контекстного меню при изменении таблицы
    const table = document.getElementById("maintable");
    if (table) {
      // Отслеживаем изменения в tbody для переинициализации контекстного меню
      const tbody = table.tBodies && table.tBodies[0];
      if (tbody) {
        const menuObserver = new MutationObserver((mutations) => {
          let shouldReinit = false;
          mutations.forEach((mutation) => {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
              // Проверяем, добавлены ли новые строки таблицы
              for (let node of mutation.addedNodes) {
                if (node.nodeType === 1 && (node.tagName === 'TR' || node.querySelector && node.querySelector('tr.table__body_row'))) {
                  shouldReinit = true;
                  break;
                }
              }
            }
          });
          if (shouldReinit) {
            // Переинициализируем контекстное меню после небольшой задержки
            setTimeout(() => {
              if (window.reinitializeContextMenu) {
                window.reinitializeContextMenu();
              }
            }, 100);
          }
        });
        menuObserver.observe(tbody, { childList: true, subtree: true });
      }
      
      const observer = new MutationObserver((mutations) => {
        let shouldEnforce = false;
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            // Check if any added nodes contain media-info elements
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === 1) { // Element node
                if (node.classList && node.classList.contains('files-page__media-info')) {
                  shouldEnforce = true;
                } else if (node.querySelector && node.querySelector('.files-page__media-info')) {
                  shouldEnforce = true;
                }
              }
            });
          }
        });
        if (shouldEnforce && window.FilesManagement && window.FilesManagement.enforceMediaInfoColumnLayout) {
          // Debounce enforcement
          setTimeout(() => {
            window.FilesManagement.enforceMediaInfoColumnLayout();
          }, 10);
        }
      });
      
      observer.observe(table, {
        childList: true,
        subtree: true
      });
    }
    
    // Initialize files pagination if table has data
    const mainTable = document.getElementById("maintable");
    const tbody = mainTable && mainTable.tBodies && mainTable.tBodies[0];
    
    if (tbody && tbody.querySelectorAll("tr.table__body_row").length > 0) {
      const pager = document.getElementById("files-pagination");
      if (pager && !pager.innerHTML) {
        // Re-render current page to initialize pagination
        const url = new URL(window.location);
        const params = new URLSearchParams(url.search);
        params.set("_t", Date.now());
        
        fetch(`${url.pathname}?${params.toString()}`, {
          method: "GET",
          headers: {
            "X-Requested-With": "XMLHttpRequest",
            Accept: "text/html",
          },
        })
          .then((response) => {
            if (!response.ok) return;
            return response.text();
          })
          .then((html) => {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, "text/html");
            const newPagination = doc.getElementById("files-pagination");
            const curPagination = document.getElementById("files-pagination");
            if (newPagination && curPagination) {
              curPagination.innerHTML = newPagination.innerHTML;
              setupFilesPaginationClickHandler();
            }
            // Enforce styles after pagination update
            if (window.FilesManagement && window.FilesManagement.enforceMediaInfoColumnLayout) {
              setTimeout(() => {
                window.FilesManagement.enforceMediaInfoColumnLayout();
              }, 50);
            }
          })
          .catch(() => {});
      }
    }

    // Strong override for Add modal Cancel: bind directly on the button to preempt inline handlers
    function bindAddCancelOverride() {
      try {
        const btn = document.getElementById('add-cancel-btn');
        if (!btn || btn._cancelOverrideBound) return;
        btn._cancelOverrideBound = true;
        try { btn.onclick = null; } catch(_) {}
        const handler = async function(e) {
          try {
            e.preventDefault();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            e.stopPropagation();
          } catch(_) {}
          try {
            if (window.__uploadInProgress === true) {
              const proceed = (typeof window.confirm === 'function')
                ? await window.confirm('Отменить загрузку? Частично загруженные файлы будут удалены.')
                : true;
              if (!proceed) return false;
              if (window.FilesManagement && typeof window.FilesManagement.cancelCurrentUploadAndCloseModal === 'function') {
                window.FilesManagement.cancelCurrentUploadAndCloseModal();
              }
              return false;
            } else {
              if (typeof window.closeModal === 'function') {
                window.closeModal('popup-add');
                return false;
              }
            }
          } catch(err) {
            window.ErrorHandler && window.ErrorHandler.handleError(err, 'files-cancel-override');
          }
          return false;
        };
        // Attach both capture and bubble to be safest
        btn.addEventListener('click', handler, true);
        btn.addEventListener('click', handler, false);
      } catch(err) {
        window.ErrorHandler && window.ErrorHandler.handleError(err, 'bindAddCancelOverride');
      }
    }

    // Bind immediately and also when modal shows
    bindAddCancelOverride();
    try {
      const addModal = document.getElementById('popup-add');
      if (addModal) {
        const obs = new MutationObserver(() => bindAddCancelOverride());
        obs.observe(addModal, { attributes: true, attributeFilter: ['class', 'style'] });
      }
    } catch(_) {}

    // Intercept cancel in Add File popup to confirm and properly abort upload
    document.addEventListener('click', async function (e) {
      const btn = e.target && e.target.closest('button#add-cancel-btn');
      if (!btn) return;
      try {
        if (window.__uploadInProgress === true) {
          e.preventDefault();
          e.stopPropagation();
          const proceed = (typeof window.confirm === 'function')
            ? await window.confirm('Отменить загрузку? Частично загруженные файлы будут удалены.')
            : true;
          if (!proceed) return;
          if (window.FilesManagement && typeof window.FilesManagement.cancelCurrentUploadAndCloseModal === 'function') {
            window.FilesManagement.cancelCurrentUploadAndCloseModal();
          }
          return;
        }
        // Not uploading: close modal normally
        if (typeof window.closeModal === 'function') {
          e.preventDefault();
          e.stopPropagation();
          window.closeModal('popup-add');
        }
      } catch (err) {
        window.ErrorHandler && window.ErrorHandler.handleError(err, 'files-cancel-click');
      }
    }, true);
  } catch (err) {
    window.ErrorHandler.handleError(err, "setupFileUploadForms");
  }
});

/**
 * Remove file row
 * @param {string} fileId - File ID
 */
function removeFileRow(fileId) {
  const fileRow = document.getElementById(fileId);
  if (fileRow) {
    fileRow.remove();
  }
}

/**
 * Setup files pagination click handler
 */
function setupFilesPaginationClickHandler() {
  try {
    const pager = document.getElementById("files-pagination");
    if (!pager) return;

    // Remove existing handler if any
    if (pager._clickBound) {
      pager.removeEventListener("click", pager._onPagerClick);
      pager._clickBound = false;
    }

    const onPagerClick = (e) => {
      const a = e.target && e.target.closest("[data-page]");
      if (!a) return;
      e.preventDefault();

      const nextPage = parseInt(a.getAttribute("data-page"), 10) || 1;
      // If search is active, delegate to search pager
      const input = document.getElementById("searchinp");
      const q = input && typeof input.value === "string" ? input.value.trim() : "";
      if (q && typeof window.filesDoFilter === 'function') {
        window.filesDoFilter(q, nextPage);
        return;
      }
      // Otherwise use files page pager
      const url = new URL(window.location);
      const catId = (window.current_category_id != null) ? window.current_category_id : (url.searchParams.get('cat_id'));
      const subId = (window.current_subcategory_id != null) ? window.current_subcategory_id : (url.searchParams.get('sub_id'));
      fetchFilesPage(nextPage, { catId, subId });
    };

    pager.addEventListener("click", onPagerClick);
    pager._clickBound = true;
    pager._onPagerClick = onPagerClick;
  } catch (err) {
    if (window.ErrorHandler) {
      window.ErrorHandler.handleError(err, "setupFilesPaginationClickHandler");
    }
  }
}

// Export functions to global scope
window.FilesPage = {
  initFilesPage,
  initFilesContextMenu,
  setupFileUploadForms,
  setupFileManagement,
  setupFormValidation,
  setupBackgroundProgress,
  setupDoubleClickHandlers,
  handleDoubleClick,
  isMediaFileUrl,
  isMediaFileRow,
  openMediaFile,
  openAudioFile,
  openVideoFile,
  handleFileAction,
  downloadFile,
  deleteFile,
  moveFile,
  renameFile,
  removeFileRow,
  setupFilesPaginationClickHandler,
};

// Global function to reinitialize double-click handlers (for use after table updates)
window.reinitFilesDoubleClick = function () {
  try {
    if (window.FilesPage && window.FilesPage.setupDoubleClickHandlers) {
      window.FilesPage.setupDoubleClickHandlers();
    }
  } catch (err) {
    window.ErrorHandler.handleError(err, "reinitFilesDoubleClick");
  }
};

// Alias for rebindFilesTable (for consistency with other pages)
window.rebindFilesTable = window.reinitFilesDoubleClick;

// ИСПРАВЛЕНО: Функция для переинициализации контекстного меню после обновления таблицы
function reinitializeContextMenu() {
  try {
    // Переинициализируем контекстное меню
    if (window.contextMenu && typeof window.contextMenu.reinitialize === 'function') {
      window.contextMenu.reinitialize();
    } else if (window.contextMenu && typeof window.contextMenu.init === 'function') {
      // Если reinitialize недоступен, переинициализируем через init
      const table = document.getElementById("maintable");
      if (table) {
        const canManage = table.getAttribute("data-can-manage") === "1";
        const canAdd = table.getAttribute("data-can-add") === "1";
        const canMarkView = table.getAttribute("data-can-mark-view") === "1";
        const canNotes = table.getAttribute("data-can-notes") === "1";
        const qs = new URLSearchParams(location.search || "");
        const disableMove = qs.get('no_move') === '1' || qs.get('embed') === '1';
        
        window.contextMenu.init({
          page: "files",
          canManage: canManage,
          canAdd: canAdd,
          canMarkView: canMarkView,
          canNotes: canNotes,
          disableMove: disableMove,
        });
      }
    }
    // Также отправляем событие для других слушателей
    try {
      const event = new CustomEvent('context-menu-reinit', { detail: { timestamp: Date.now() } });
      document.dispatchEvent(event);
    } catch(_) {}
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError(err, "reinitializeContextMenu");
  }
}

// Экспортируем функцию глобально
window.reinitializeContextMenu = reinitializeContextMenu;

/**
 * Setup socket synchronization for files page
 */
function setupFilesSocketSync() {
  if (window._filesSocketSyncInitialized) return;
  window._filesSocketSyncInitialized = true;

  if (window.SyncManager && typeof window.SyncManager.on === "function") {
    if (!window.__filesSyncBound) {
      window.__filesSyncBound = true;

      let joinAttempts = 0;
      const maxJoinAttempts = 50;
      const joinRoomWhenReady = () => {
        if (window.SyncManager && window.SyncManager.isConnected()) {
          window.SyncManager.joinRoom("files");
        } else if (joinAttempts < maxJoinAttempts) {
          joinAttempts++;
          setTimeout(joinRoomWhenReady, 100);
        }
      };

      joinRoomWhenReady();

      // Handle files:changed event for general file updates
      window.SyncManager.on("files:changed", (data) => {
        if (
          data.originClientId &&
          data.originClientId === window.__filesClientId
        ) {
          return;
        }

        if (window.FilesManagement && window.FilesManagement.debouncedSync) {
          window.FilesManagement.debouncedSync();
        }
      });

      // Keep top menus (categories/subcategories) in sync with Categories page
      const refreshTopMenus = function(){
        try {
          const url = new URL(window.location.href);
          // Force-bust cache
          url.searchParams.set('_t', String(Date.now()));
          fetch(url.toString(), {
            method: 'GET',
            headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'text/html' },
            credentials: 'include',
          }).then(function(r){ if (!r.ok) return null; return r.text(); })
          .then(function(html){
            if (!html) return;
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const newCat = doc.querySelector('.subbar.cat .subbar__group');
            const newSub = doc.querySelector('.subbar.subcat .subbar__group');
            const curCat = document.querySelector('.subbar.cat .subbar__group');
            const curSub = document.querySelector('.subbar.subcat .subbar__group');
            if (newCat && curCat) curCat.innerHTML = newCat.innerHTML;
            if (newSub && curSub) curSub.innerHTML = newSub.innerHTML;
          }).catch(function(_){ });
        } catch(_) {}
      };

      // React to categories/subcategories changes from Categories page
      window.SyncManager.on('categories:changed', function(){ refreshTopMenus(); });
      window.SyncManager.on('subcategories:changed', function(){ refreshTopMenus(); });

      // Handle files:maintenance_completed event for maintenance completion
      window.SyncManager.on("files:maintenance_completed", (data) => {
        try {

          if (window.showToast) {
            window.showToast(
              `Обслуживание файлов завершено. Обновлено: ${data.updated}, Создано: ${data.created}, Ошибок: ${data.errors}`,
              "success"
            );
          }

          // Force refresh the files table
          if (
            window.FilesManagement &&
            window.FilesManagement.softRefreshFilesTable
          ) {
            setTimeout(() => {
              window.FilesManagement.softRefreshFilesTable(true);
            }, 1000);
          }
        } catch (err) {
          window.ErrorHandler && window.ErrorHandler.handleError("Error handling files:maintenance_completed:", err, "files");
        }
      });

      // Handle files:metadata_updated event for metadata updates
      window.SyncManager.on("files:metadata_updated", (data) => {
        try {

          if (window.showToast) {
            window.showToast("Метаданные файлов обновлены", "info");
          }

          // Soft refresh the files table
          if (window.FilesManagement && window.FilesManagement.debouncedSync) {
            window.FilesManagement.debouncedSync();
          }
        } catch (err) {
          window.ErrorHandler && window.ErrorHandler.handleError("Error handling files:metadata_updated:", err, "files");
        }
      });
    }
  }
}

// Initialize socket sync when DOM is ready
document.addEventListener("DOMContentLoaded", function () {
  try {
    // Use requestAnimationFrame for better performance
    requestAnimationFrame(() => {
      // Delay to ensure other scripts are loaded
      setTimeout(setupFilesSocketSync, 500); // Reduced from 1000ms
    });
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error initializing files socket sync:", err, "files");
  }
});

// Mark file as viewed
window.markViewedAjax = function (fileId) {
  try {

    // Get view URL from row data (same as context menu)
    const row = document.querySelector(`tr[data-id="${fileId}"]`) || document.getElementById(String(fileId));
    const url = row && row.getAttribute("data-view-url");
    
    if (!url) {
      throw new Error("View URL not found for this file");
    }

    // Send GET request to mark file as viewed (same as context menu)
    fetch(url, {
      method: "GET",
      credentials: "include",
      headers: {
        "X-Requested-With": "XMLHttpRequest",
        "X-Client-Id": window.__filesClientId || "unknown",
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        // Refresh the files table to update the UI after a short delay
        setTimeout(() => {
          if (
            window.FilesManagement &&
            window.FilesManagement.softRefreshFilesTable
          ) {
            window.FilesManagement.softRefreshFilesTable(true);
          }
        }, 50);
      })
      .catch((error) => {
        window.ErrorHandler && window.ErrorHandler.handleError("Error marking file as viewed:", error, "files");
        window.ErrorHandler.handleError(error, "markViewedAjax");
      });
  } catch (error) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error in markViewedAjax:", error, "files");
    window.ErrorHandler.handleError(error, "markViewedAjax");
  }
};

// Open registrator import modal
window.openRegistratorImport = function () {
  try {
    // ИСПРАВЛЕНО: Сохраняем cat_id и sub_id в момент открытия модального окна
    // Это предотвращает проблему, когда пользователь переключается на другую страницу
    // между открытием модального окна и отправкой запроса
    var catId = 0;
    var subId = 0;
    
    // Приоритет 1: URL параметры текущей страницы
    try {
      var urlParams = new URLSearchParams(window.location.search);
      var urlCatId = urlParams.get("cat_id");
      var urlSubId = urlParams.get("sub_id");
      if (urlCatId && urlSubId) {
        catId = parseInt(urlCatId, 10) || 0;
        subId = parseInt(urlSubId, 10) || 0;
      }
    } catch (e) {
    }
    
    // Приоритет 2: data-атрибуты body
    if (!catId || !subId) {
      try {
        var bodyCatId = document.body.getAttribute('data-current-category-id');
        var bodySubId = document.body.getAttribute('data-current-subcategory-id');
        if (bodyCatId && bodySubId) {
          catId = parseInt(bodyCatId, 10) || 0;
          subId = parseInt(bodySubId, 10) || 0;
        }
      } catch (e) {
      }
    }
    
    // Приоритет 3: глобальные переменные
    if (!catId || !subId) {
      try {
        catId = catId || (window.current_category_id ? parseInt(window.current_category_id, 10) : 0) || 0;
        subId = subId || (window.current_subcategory_id ? parseInt(window.current_subcategory_id, 10) : 0) || 0;
      } catch (e) {
      }
    }
    
    // Сохраняем значения в data-атрибуты модального окна
    var modal = document.getElementById('popup-import-registrator');
    if (modal && catId && subId) {
      modal.setAttribute('data-cat-id', String(catId));
      modal.setAttribute('data-sub-id', String(subId));
    } else if (modal) {
    }
    
    // Open the modal
    openModal('popup-import-registrator');
    
    // Reset all parameter fields
    for (let i = 1; i <= 5; i++) {
      const wrap = document.getElementById(`reg-param-${i}-wrap`);
      const select = document.getElementById(`reg-param-${i}`);
      if (wrap && select) {
        wrap.classList.add('d-none');
        select.innerHTML = '';
      }
    }
    
    // Hide error message
    const errorMsg = document.getElementById('reg-error-message');
    const errorText = document.getElementById('reg-error-text');
    const paramsContainer = document.getElementById('reg-params-container');
    const paramsHint = document.getElementById('reg-params-hint');
    if (errorMsg) errorMsg.classList.add('d-none');
    if (paramsContainer) paramsContainer.classList.remove('d-none');
    if (paramsHint) paramsHint.classList.remove('d-none');
    
    // Hide and reset files list
    const filesWrap = document.getElementById('reg-files-wrap');
    const filesList = document.getElementById('reg-files-list');
    if (filesWrap) filesWrap.classList.add('d-none');
    if (filesList) filesList.innerHTML = '<div class="text-muted text-center">Выберите параметры для отображения файлов</div>';
    
    // Load registrators list into the picker
    const picker = document.getElementById('reg-picker');
    if (!picker) {
      window.ErrorHandler && window.ErrorHandler.handleError("Registrator picker not found", "files");
      return;
    }
    
    // Reset picker value
    picker.value = '';
    
    // Remove old change handler to avoid duplicates
    picker.onchange = null;

    // Fetch registrators from API
    fetch('/api/registrators', {
      credentials: 'same-origin'
    })
      .then(function(response) {
        return response.json();
      })
      .then(function(data) {
        const registrators = data.items || [];
        
        // Clear and populate picker
        picker.innerHTML = '<option value="">Выберите регистратор</option>';
        
        if (registrators.length > 0) {
          registrators.forEach(function(r) {
            const option = document.createElement('option');
            option.value = r.id;
            option.textContent = r.name || 'Unnamed';
            if (r.url_template) {
              option.setAttribute('data-template', r.url_template);
            }
            if (r.path_placeholders && r.path_placeholders.length) {
              option.setAttribute('data-path-placeholders', JSON.stringify(r.path_placeholders));
            } else if (r.url_template) {
              option.setAttribute(
                'data-path-placeholders',
                JSON.stringify(parsePathPlaceholdersFromTemplate(r.url_template))
              );
            }
            picker.appendChild(option);
          });
          
          // Set up change handler
          picker.onchange = function() {
            if (!picker.value) {
              // Hide error and parameters when no registrator selected
              const errorMsg = document.getElementById('reg-error-message');
              const paramsContainer = document.getElementById('reg-params-container');
              const paramsHint = document.getElementById('reg-params-hint');
              if (errorMsg) errorMsg.classList.add('d-none');
              if (paramsContainer) paramsContainer.classList.remove('d-none');
              if (paramsHint) paramsHint.classList.remove('d-none');
              // Hide all parameter fields
              for (let i = 1; i <= 5; i++) {
                const wrap = document.getElementById(`reg-param-${i}-wrap`);
                if (wrap) wrap.classList.add('d-none');
              }
              return;
            }
            loadRegistratorLevel(parseInt(picker.value), 1);
          };
        } else {
          const option = document.createElement('option');
          option.value = '';
          option.textContent = 'Нет доступных регистраторов';
          picker.appendChild(option);
        }
      })
      .catch(function(err) {
        window.ErrorHandler && window.ErrorHandler.handleError("Error loading registrators:", err, "files");
        window.ErrorHandler && window.ErrorHandler.handleError(err, "openRegistratorImport");
        picker.innerHTML = '<option value="">Ошибка загрузки регистраторов</option>';
      });
  } catch (error) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error opening registrator import modal:", error, "files");
    window.ErrorHandler.handleError(error, "openRegistratorImport");
  }
};

// Show error message and hide parameter fields
function showRegistratorError(message) {
  try {
    const errorMsg = document.getElementById('reg-error-message');
    const errorText = document.getElementById('reg-error-text');
    const paramsContainer = document.getElementById('reg-params-container');
    const paramsHint = document.getElementById('reg-params-hint');
    
    // Hide all parameter fields
    for (let i = 1; i <= 5; i++) {
      const wrap = document.getElementById(`reg-param-${i}-wrap`);
      if (wrap) wrap.classList.add('d-none');
    }
    
    // Hide parameters container and hint
    if (paramsContainer) paramsContainer.classList.add('d-none');
    if (paramsHint) paramsHint.classList.add('d-none');
    
    // Show error message
    if (errorMsg && errorText) {
      errorText.textContent = message || 'Не удалось получить параметры регистратора';
      errorMsg.classList.remove('d-none');
    }
    
    // Hide files list
    const filesWrap = document.getElementById('reg-files-wrap');
    if (filesWrap) filesWrap.classList.add('d-none');
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error showing registrator error:", err, "files");
  }
}

var REG_PLACEHOLDER_LABELS = {
  date: 'Дата',
  user: 'Пользователь',
  time: 'Время',
  type: 'Тип',
  file: 'Файл'
};

function parsePathPlaceholdersFromTemplate(tpl) {
  var names = [];
  if (!tpl) return names;
  var re = /<\s*([a-zA-Z0-9_\-]+)\s*>|\{\s*([a-zA-Z0-9_\-]+)\s*\}/g;
  var m;
  while ((m = re.exec(tpl))) {
    var n = (m[1] || m[2] || '').toLowerCase();
    if (n && n !== 'file' && names.indexOf(n) === -1) names.push(n);
  }
  return names;
}

function getSelectedRegistratorMeta() {
  var picker = document.getElementById('reg-picker');
  var opt = picker && picker.selectedOptions && picker.selectedOptions[0];
  if (!opt || !opt.value) return null;
  var pathPh = [];
  try {
    pathPh = JSON.parse(opt.getAttribute('data-path-placeholders') || '[]');
  } catch (_) {}
  if (!pathPh.length) {
    pathPh = parsePathPlaceholdersFromTemplate(opt.getAttribute('data-template') || '');
  }
  if (!pathPh.length) {
    pathPh = ['date', 'user', 'time', 'type'];
  }
  return {
    id: parseInt(opt.value, 10),
    pathPlaceholders: pathPh,
    template: opt.getAttribute('data-template') || ''
  };
}

function getRegPathPartsFromUI() {
  var meta = getSelectedRegistratorMeta();
  if (!meta) return {};
  var parts = {};
  meta.pathPlaceholders.forEach(function (ph, idx) {
    var el = document.getElementById('reg-param-' + (idx + 1));
    if (el && el.value) parts[ph] = el.value;
  });
  return parts;
}

function getRegParentPath(upToLevel) {
  var meta = getSelectedRegistratorMeta();
  if (!meta) return '';
  var vals = [];
  var limit = upToLevel != null ? upToLevel - 1 : meta.pathPlaceholders.length;
  for (var i = 0; i < limit && i < meta.pathPlaceholders.length; i++) {
    var el = document.getElementById('reg-param-' + (i + 1));
    if (!el || !el.value) break;
    vals.push(el.value);
  }
  return vals.join('/');
}

function getRegPlaceholderLabel(name) {
  return REG_PLACEHOLDER_LABELS[name] || name;
}

// Load registrator level (level = 1-based index into path_placeholders)
function loadRegistratorLevel(rid, level) {
  try {
    const meta = getSelectedRegistratorMeta();
    if (!meta) return;
    const pathPh = meta.pathPlaceholders;
    const currentLevel = pathPh[level - 1];
    const isLastPathLevel = level === pathPh.length;

    if (!currentLevel) return;

    if (level === 1) {
      for (let i = pathPh.length + 1; i <= 5; i++) {
        const extraWrap = document.getElementById(`reg-param-${i}-wrap`);
        const extraSelect = document.getElementById(`reg-param-${i}`);
        if (extraWrap) extraWrap.classList.add('d-none');
        if (extraSelect) {
          extraSelect.innerHTML = '<option value="">Выберите...</option>';
          extraSelect.removeAttribute('data-placeholder');
        }
      }
    }

    const parent = getRegParentPath(level);

    const wrap = document.getElementById(`reg-param-${level}-wrap`);
    const select = document.getElementById(`reg-param-${level}`);
    const label = document.getElementById(`reg-param-${level}-label`);

    if (!wrap || !select || !label) return;

    label.textContent = getRegPlaceholderLabel(currentLevel);
    select.setAttribute('data-placeholder', currentLevel);

    const url = `/registrators/${rid}/browse?level=${encodeURIComponent(currentLevel)}&parent=${encodeURIComponent(parent)}`;
    
    fetch(url, {
      credentials: 'same-origin'
    })
      .then(function(response) {
        if (!response.ok) {
          return response.json().then(function(errData) {
            throw new Error(errData.message || 'Ошибка при получении параметров');
          });
        }
        return response.json();
      })
      .then(function(data) {
        // Check for error status first
        if (data.status === 'error') {
          if (level === 1) {
            // Show error message and hide all parameter fields
            showRegistratorError(data.message || 'Не удалось получить данные регистратора');
          } else {
            // For deeper levels, just hide the field silently
            wrap.classList.add('d-none');
          }
          return;
        }
        
        // Hide error message if it was shown (only if we have success)
        const errorMsg = document.getElementById('reg-error-message');
        const paramsContainer = document.getElementById('reg-params-container');
        const paramsHint = document.getElementById('reg-params-hint');
        if (errorMsg) errorMsg.classList.add('d-none');
        if (paramsContainer) paramsContainer.classList.remove('d-none');
        if (paramsHint) paramsHint.classList.remove('d-none');
        
        if (data.status === 'success' && data.entries) {
          // Populate select
          select.innerHTML = '<option value="">Выберите...</option>';
          const filteredEntries = [];
          data.entries.forEach(function(entry) {
            // Filter out LOG/ entries for 'type' level
            if (currentLevel === 'type' && entry.startsWith('LOG')) {
              return;
            }
            filteredEntries.push(entry);
            const option = document.createElement('option');
            option.value = entry;
            option.textContent = entry;
            select.appendChild(option);
          });
          
          // If no entries after filtering, show error (especially for first level)
          if (filteredEntries.length === 0) {
            if (level === 1) {
              showRegistratorError('Не удалось получить данные регистратора. Регистратор не доступен.');
            } else {
              // For subsequent levels, just hide the field
              wrap.classList.add('d-none');
            }
            return;
          }
          
          // Show wrapper immediately
          wrap.classList.remove('d-none');
          
          if (filteredEntries.length === 1) {
            select.value = filteredEntries[0];
            if (isLastPathLevel) {
              setTimeout(function() {
                loadRegistratorFiles(rid);
              }, 100);
            } else {
              setTimeout(function() {
                loadRegistratorLevel(rid, level + 1);
              }, 100);
            }
          } else {
            for (let i = level + 1; i <= 5; i++) {
              const nextWrap = document.getElementById(`reg-param-${i}-wrap`);
              const nextSelect = document.getElementById(`reg-param-${i}`);
              if (nextWrap && nextSelect) {
                nextWrap.classList.add('d-none');
                nextSelect.innerHTML = '<option value="">Выберите...</option>';
                nextSelect.removeAttribute('data-placeholder');
                nextSelect.onchange = null;
              }
            }

            if (!isLastPathLevel) {
              const filesWrap = document.getElementById('reg-files-wrap');
              if (filesWrap) filesWrap.classList.add('d-none');
            }

            if (isLastPathLevel) {
              loadRegistratorFiles(rid);
            }

            if (!isLastPathLevel) {
              select.onchange = function() {
                loadRegistratorLevel(rid, level + 1);
              };
            } else {
              select.onchange = function() {
                const filesWrap = document.getElementById('reg-files-wrap');
                if (filesWrap) filesWrap.classList.add('d-none');
                loadRegistratorFiles(rid);
              };
            }
          }
        } else if (data.status === 'success' && (!data.entries || data.entries.length === 0)) {
          // Success status but empty entries - treat as error for first level
          if (level === 1) {
            showRegistratorError('Не удалось получить параметры регистратора. Регистратор может быть недоступен.');
          } else {
            // For subsequent levels, just hide the field
            wrap.classList.add('d-none');
          }
        } else if (data.status && data.status !== 'success' && data.status !== 'error') {
          // Unknown status
          if (level === 1) {
            showRegistratorError(data.message || 'Неизвестная ошибка при получении параметров');
          } else {
            wrap.classList.add('d-none');
          }
        }
      })
      .catch(function(err) {
        window.ErrorHandler && window.ErrorHandler.handleError("Error loading level:", err, "files");
        window.ErrorHandler && window.ErrorHandler.handleError(err, "loadRegistratorLevel");
        // Show error message and hide all parameter fields
        if (level === 1) {
          // Show error message only for the first level
          const errorText = err.message || 'Ошибка при получении параметров регистратора';
          showRegistratorError(errorText);
        } else {
          // For subsequent levels, hide the field silently
          wrap.classList.add('d-none');
        }
      });
  } catch (error) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error in loadRegistratorLevel:", error, "files");
    window.ErrorHandler.handleError(error, "loadRegistratorLevel");
  }
}

// Load registrator files list
function loadRegistratorFiles(rid) {
  try {
    const meta = getSelectedRegistratorMeta();
    if (!meta) return;
    const parts = getRegPathPartsFromUI();

    if (Object.keys(parts).length < meta.pathPlaceholders.length) {
      const filesWrap = document.getElementById('reg-files-wrap');
      if (filesWrap) filesWrap.classList.add('d-none');
      return;
    }

    const parent = meta.pathPlaceholders.map(function (ph) { return parts[ph]; }).join('/');
    const url = `/registrators/${rid}/browse?level=file&parent=${encodeURIComponent(parent)}`;
    
    fetch(url, {
      credentials: 'same-origin'
    })
      .then(function(response) {
        if (!response.ok) {
          return response.json().then(function(errData) {
            throw new Error(errData.message || 'Ошибка при получении списка файлов');
          });
        }
        return response.json();
      })
      .then(function(data) {
        if (data.status === 'error') {
          // Show error message
          showRegistratorError(data.message || 'Не удалось получить список файлов');
          return;
        }
        
        const filesWrap = document.getElementById('reg-files-wrap');
        const filesList = document.getElementById('reg-files-list');
        
        if (!filesWrap || !filesList) {
          return;
        }
        
        if (data.status === 'success' && data.entries && data.entries.length > 0) {
          // Show files list
          filesWrap.classList.remove('d-none');
          
          // Populate files list
          filesList.innerHTML = '';
          data.entries.forEach(function(file) {
            const checkbox = document.createElement('div');
            checkbox.className = 'form-check';
            checkbox.innerHTML = `
              <input class="form-check-input" type="checkbox" value="${file}" id="reg-file-${file}" data-reg-file="${file}">
              <label class="form-check-label" for="reg-file-${file}">
                ${file}
              </label>
            `;
            filesList.appendChild(checkbox);
          });
          
          // Add change listeners to enforce max selection
          const checkboxes = filesList.querySelectorAll('input[type="checkbox"]');
          const maxFiles = parseInt(document.getElementById('max-upload-files')?.value || '5') || 5;
          checkboxes.forEach(function(checkbox) {
            checkbox.addEventListener('change', function() {
              const checked = filesList.querySelectorAll('input[type="checkbox"]:checked').length;
              if (checked >= maxFiles) {
                checkboxes.forEach(function(cb) {
                  if (!cb.checked) {
                    cb.disabled = true;
                  }
                });
              } else {
                checkboxes.forEach(function(cb) {
                  cb.disabled = false;
                });
              }
            });
          });
        } else {
          // Show "no files" message
          filesWrap.classList.remove('d-none');
          filesList.innerHTML = '<div class="text-muted text-center">Файлы не найдены</div>';
        }
      })
      .catch(function(err) {
        window.ErrorHandler && window.ErrorHandler.handleError("Error loading files:", err, "files");
        window.ErrorHandler && window.ErrorHandler.handleError(err, "loadRegistratorFiles");
        // Show error message
        const errorText = err.message || 'Ошибка при получении списка файлов';
        showRegistratorError(errorText);
      });
  } catch (error) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error in loadRegistratorFiles:", error, "files");
    window.ErrorHandler.handleError(error, "loadRegistratorFiles");
  }
}

// Submit registrator import
window.submitRegistratorImport = function () {
  try {
    var checkedBoxes = document.querySelectorAll(
      "#reg-files-list input[type='checkbox']:checked"
    );
    if (checkedBoxes.length === 0) {
          if (window.showToast) {
        window.showToast(
          "Выберите хотя бы один файл для загрузки",
          "error"
        );
      }
      return;
    }

    var selectedFiles = Array.from(checkedBoxes).map(function (cb) {
      return cb.value;
    });

    // Get registrator info
    var sel = document.getElementById("reg-picker");
    var opt = sel && sel.selectedOptions && sel.selectedOptions[0];
    var registratorName = opt ? opt.textContent : "Неизвестный регистратор";
    var registratorId = opt ? opt.value : null;

    // Build full URLs for selected files
    var fileUrls = selectedFiles.map(function (fileName) {
      return buildFileUrl(fileName);
    });

    // Check if we can start new upload
    fetch("/api/active-uploads")
      .then((response) => response.json())
      .then((data) => {
        if (!data.can_start_new) {
          if (window.showToast) {
            window.showToast(
              `Достигнут лимит одновременных загрузок (${data.active_uploads}/${data.max_parallel}). Дождитесь завершения одной из загрузок.`,
              "warning"
            );
          }
          // Don't return here - allow user to configure parameters
          // The actual upload will be blocked later
        }

        // Start background upload only if we can start new uploads
        if (data.can_start_new) {
          startBackgroundUpload(
            fileUrls,
            selectedFiles,
            registratorName,
            registratorId
          );
        }
      })
      .catch((err) => {
        window.ErrorHandler && window.ErrorHandler.handleError("Error checking upload limit:", err, "files");
        if (window.showToast) {
          window.showToast("Ошибка при проверке лимита загрузок", "error");
        }
      });
  } catch (err) {
    if (window.showToast) {
      window.showToast("Ошибка при загрузке файлов", "error");
    }
  }
};

function buildFileUrl(fileName) {
  try {
    var meta = getSelectedRegistratorMeta();
    if (!meta || !meta.template) return "";

    var tpl = meta.template;
    var parts = getRegPathPartsFromUI();
    var url = tpl;

    Object.keys(parts).forEach(function (ph) {
      url = url.split('{' + ph + '}').join(parts[ph]);
      url = url.split('<' + ph + '>').join(parts[ph]);
    });

    if (url.indexOf('{file}') !== -1) {
      url = url.split('{file}').join(fileName);
    } else if (url.indexOf('<file>') !== -1) {
      url = url.split('<file>').join(fileName);
    } else {
      url = url.replace(/\/+$/, '') + '/' + fileName;
    }

    return url;
  } catch (err) {
    return "";
  }
}

function startBackgroundUpload(
  fileUrls,
  fileNames,
  registratorName,
  registratorId
) {
  try {
    // Check upload limit before starting
    fetch("/api/active-uploads")
      .then((response) => response.json())
      .then((data) => {
        if (!data.can_start_new) {
          if (window.showToast) {
            window.showToast(
              `Достигнут лимит одновременных загрузок (${data.active_uploads}/${data.max_parallel}). Дождитесь завершения одной из загрузок.`,
              "warning"
            );
          }
          return;
        }

        // Proceed with upload
        proceedWithUpload(
          fileUrls,
          fileNames,
          registratorName,
          registratorId
        );
      })
      .catch((err) => {
        window.ErrorHandler && window.ErrorHandler.handleError("Error checking upload limit:", err, "files");
        if (window.showToast) {
          window.showToast("Ошибка при проверке лимита загрузок", "error");
        }
      });
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error in startBackgroundUpload:", err, "files");
    if (window.showToast) {
      window.showToast("Ошибка при запуске загрузки", "error");
    }
  }
}

function proceedWithUpload(
  fileUrls,
  fileNames,
  registratorName,
  registratorId
) {
  try {
    // ИСПРАВЛЕНО: Используем cat_id и sub_id, сохраненные при открытии модального окна
    // Это предотвращает проблему, когда пользователь переключается на другую страницу
    // между открытием модального окна и отправкой запроса
    
    var catId = 0;
    var subId = 0;
    
    // Приоритет 1: data-атрибуты модального окна (сохранены при открытии)
    var modal = document.getElementById("popup-import-registrator");
    if (modal) {
      try {
        var modalCatId = modal.getAttribute('data-cat-id');
        var modalSubId = modal.getAttribute('data-sub-id');
        if (modalCatId && modalSubId) {
          catId = parseInt(modalCatId, 10) || 0;
          subId = parseInt(modalSubId, 10) || 0;
        }
      } catch (e) {
      }
    }
    
    // Приоритет 2: URL параметры текущей страницы (fallback, если модальное окно не сохранило)
    if (!catId || !subId) {
      try {
        var urlParams = new URLSearchParams(window.location.search);
        var urlCatId = urlParams.get("cat_id");
        var urlSubId = urlParams.get("sub_id");
        if (urlCatId && urlSubId) {
          catId = parseInt(urlCatId, 10) || 0;
          subId = parseInt(urlSubId, 10) || 0;
        }
      } catch (e) {
      }
    }
    
    // Приоритет 3: data-атрибуты body
    if (!catId || !subId) {
      try {
        var bodyCatId = document.body.getAttribute('data-current-category-id');
        var bodySubId = document.body.getAttribute('data-current-subcategory-id');
        if (bodyCatId && bodySubId) {
          catId = parseInt(bodyCatId, 10) || 0;
          subId = parseInt(bodySubId, 10) || 0;
        }
      } catch (e) {
      }
    }
    
    // Приоритет 4: глобальные переменные (последний fallback)
    if (!catId || !subId) {
      try {
        catId = catId || (window.current_category_id ? parseInt(window.current_category_id, 10) : 0) || 0;
        subId = subId || (window.current_subcategory_id ? parseInt(window.current_subcategory_id, 10) : 0) || 0;
      } catch (e) {
      }
    }

    if (!catId || !subId) {
      if (window.showToast) {
        window.showToast(
          "Не удалось определить категорию и подкатегорию для загрузки. Закройте модальное окно и откройте его заново на странице нужного наряда.",
          "error"
        );
      }
      return;
    }
    

    // Start background upload asynchronously to avoid blocking UI
    setTimeout(() => {
      fetch("/api/registrator-upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({
          file_urls: fileUrls,
          file_names: fileNames,
          registrator_name: registratorName,
          registrator_id: registratorId,
          cat_id: catId,
          sub_id: subId,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.status === "success") {
            
            // Reset form
            resetRegistratorForm();
            
            // Close modal properly using modal manager
            if (typeof window.closeModal === "function") {
              window.closeModal("popup-import-registrator");
            } else {
              // Fallback: manual close
              var modal = document.getElementById("popup-import-registrator");
              if (modal) {
                modal.style.display = "none";
                modal.classList.remove("active");
                // Remove backdrop if exists
                var backdrop = document.getElementById("popup-import-registrator-backdrop");
                if (backdrop) {
                  backdrop.remove();
                }
              }
            }
            
            // Ensure scroll is restored after modal close
            setTimeout(function() {
              document.body.style.overflow = "";
              document.documentElement.style.overflow = "";
            }, 100);

            // Start monitoring upload progress
            monitorUploadProgress(data.upload_id, registratorName);

            // Show persistent progress indicator
            showPersistentProgressIndicator(
              data.upload_id,
              registratorName,
              fileNames.length
            );
          } else {
          if (window.showToast) {
              // Проверяем, является ли это ошибкой лимита загрузок
              if (
                data.error &&
                data.error.includes(
                  "Maximum parallel uploads limit reached"
                )
              ) {
                window.showToast(
                  `Достигнут лимит одновременных загрузок (${data.active_uploads}/${data.max_parallel}). Попробуйте позже или очистите неактивные загрузки.`,
                  "warning"
                );

                // Добавляем кнопку очистки в тост
                setTimeout(() => {
                  const toast = document.querySelector(".toast.show");
                  if (toast) {
                    const toastBody = toast.querySelector(".toast-body");
                    if (toastBody) {
                      const cleanupBtn = document.createElement("button");
                      cleanupBtn.className =
                        "btn btn-sm btn-outline-warning ms-2";
                      cleanupBtn.textContent = "Очистить";
                      cleanupBtn.onclick = () => {
                        cleanupInactiveUploads();
                        toast.remove();
                      };
                      toastBody.appendChild(cleanupBtn);
                    }
                  }
                }, 100);
              } else {
                window.showToast(
                  data.error || "Ошибка при запуске загрузки",
                  "error"
                );
              }
            }
          }
        })
        .catch((err) => {
          window.ErrorHandler && window.ErrorHandler.handleError("Error starting upload:", err, "files");
          if (window.showToast) {
            window.showToast("Ошибка при запуске загрузки", "error");
          }
        });
    }, 100);
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error in proceedWithUpload:", err, "files");
    if (window.showToast) {
      window.showToast("Ошибка при загрузке файлов", "error");
    }
  }
}

function resetRegistratorForm() {
  try {
    // Reset registrator picker
    var regPicker = document.getElementById("reg-picker");
    if (regPicker) {
      regPicker.selectedIndex = 0;
    }

    // Hide all parameter fields
    for (var i = 1; i <= 5; i++) {
      var wrap = document.getElementById("reg-param-" + i + "-wrap");
      if (wrap) {
        wrap.classList.add("d-none");
        wrap.style.display = "";
      }
    }

    // Clear file list
    var fileList = document.getElementById("reg-file-list");
    if (fileList) {
      fileList.innerHTML = "";
    }

    // Clear textarea
    var textarea = document.getElementById("reg-files-textarea");
    if (textarea) {
      textarea.value = "";
    }

    // Reset all checkboxes
    var checkboxes = document.querySelectorAll("#reg-files-list input[type='checkbox']");
    checkboxes.forEach(function (cb) {
      cb.checked = false;
    });
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error resetting registrator form:", err, "files");
  }
}

function showPersistentProgressIndicator(
  uploadId,
  registratorName,
  totalFiles
) {
  try {
    
    // Create persistent progress indicator
    var progressId = "persistent-progress-" + uploadId;
    var existingIndicator = document.getElementById(progressId);
    if (existingIndicator) {
      existingIndicator.remove();
    }

    var indicator = document.createElement("div");
    indicator.id = progressId;
    indicator.className = "persistent-progress-indicator";
    
    // Add to DOM first, then calculate position
    document.body.appendChild(indicator);
    
    // Set CSS styles first
    indicator.style.cssText = `
      position: fixed;
      right: 20px;
      background: var(--modal-bg, #ffffff);
      border: 1px solid var(--control-border, #dee2e6);
      border-radius: 6px;
      padding: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.12);
      z-index: 10000;
      min-width: 280px;
      max-width: 320px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: var(--body-text, #000000);
    `;
    
    // Check if indicator is visible
    var rect = indicator.getBoundingClientRect();
    
    // Recalculate all toast positions to ensure proper spacing
    recalculateToastPositions();

    indicator.innerHTML = `
      <div class="progress-header">
        <div class="progress-icon"></div>
        <div class="progress-title">Загрузка с регистратора &quot;${registratorName}&quot;</div>
        <div class="progress-actions">
          <button class="progress-btn" onclick="window.cancelUpload('${uploadId}')">Отменить</button>
          <button class="progress-btn" onclick="this.parentElement.parentElement.remove()">&times;</button>
        </div>
      </div>
      <div class="progress-text">
        <div style="display: flex; justify-content: space-between;">
          <span>Файлов: <span id="progress-files-${uploadId}">0/${totalFiles}</span></span>
          <span id="progress-percent-${uploadId}">0%</span>
        </div>
        <div class="progress-bar">
          <div id="progress-bar-${uploadId}" class="progress-fill" style="width: 0%;"></div>
        </div>
      </div>
      <div class="progress-status">
        <div id="progress-status-${uploadId}">Подготовка...</div>
      </div>
    `;

    // Store upload info in localStorage for persistence across page reloads
    var uploadInfo = {
      upload_id: uploadId,
      registrator_name: registratorName,
      total_files: totalFiles,
      start_time: Date.now(),
    };
    localStorage.setItem("upload_" + uploadId, JSON.stringify(uploadInfo));
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error showing persistent progress indicator:", err, "files");
  }
}

function monitorUploadProgress(uploadId, registratorName) {
  var progressInterval = setInterval(function () {
    // Проверяем состояние соединения для оптимизации запросов
    const connectionState = window.SyncManager.getConnectionState();
    if (!connectionState.connected) {
      // Если сокет не подключен, пропускаем этот цикл, но не останавливаем мониторинг
      return;
    }

    fetch(`/api/upload-status/${uploadId}`)
      .then((response) => {
        if (response.status === 404) {
          // Upload job not found (server restart), stop monitoring
          clearInterval(progressInterval);
          hideImportProgress();
          hidePersistentProgress(uploadId);
          removeToastFromStorage(uploadId);

          if (window.showToast) {
            window.showToast(
              "Загрузка была прервана из-за перезагрузки сервера",
              "warning"
            );
          }
          return null; // Stop processing
        }
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        if (!data) return; // Skip if 404 was handled
        if (data.status === "success") {
          var upload = data.upload;

          // Update progress indicators
          updateProgressIndicators(uploadId, upload);

          if (upload.status === "completed") {
            // Upload completed successfully
            clearInterval(progressInterval);
            hideImportProgress();
            hidePersistentProgress(uploadId);
            removeToastFromStorage(uploadId);

            if (window.showToast) {
              window.showToast(
                `Загрузка завершена: ${upload.completed_files} файлов`,
                "success"
              );
            }

            // Refresh files table
            setTimeout(function () {
          if (
            window.FilesManagement &&
            window.FilesManagement.softRefreshFilesTable
          ) {
            window.FilesManagement.softRefreshFilesTable(true);
              }
            }, 1000);
          } else if (upload.status === "failed") {
            // Upload failed
            clearInterval(progressInterval);
            hideImportProgress();
            hidePersistentProgress(uploadId);
            removeToastFromStorage(uploadId);

            if (window.showToast) {
              window.showToast(
                `Загрузка не удалась: ${upload.error || "Неизвестная ошибка"}`,
                "error"
              );
            }
          }
        }
      })
      .catch((err) => {
        window.ErrorHandler && window.ErrorHandler.handleError(`[DEBUG] Error checking upload status:`, err, "files");
        // Don't stop monitoring on network errors, just log them
      });
  }, 2000); // Check every 2 seconds
}

function updateProgressIndicators(uploadId, upload) {
  try {
    
    // Update persistent progress indicator
    var filesSpan = document.getElementById("progress-files-" + uploadId);
    var percentSpan = document.getElementById("progress-percent-" + uploadId);
    var barDiv = document.getElementById("progress-bar-" + uploadId);
    var statusDiv = document.getElementById("progress-status-" + uploadId);

    if (filesSpan) {
      filesSpan.textContent = `${upload.completed_files}/${upload.total_files}`;
    }
    // Calculate progress: completed files + current file progress
    var completed = upload.completed_files || 0;
    var total = upload.total_files || 1;
    var currentFileProgress = upload.current_file_progress || 0;
    
    // Add current file's progress (0-100) to completed files count
    var totalProgress = completed + (currentFileProgress / 100);
    var percent = Math.round((totalProgress / total) * 100);
    
    if (percentSpan) {
      percentSpan.textContent = percent + "%";
    }
    if (barDiv) {
      barDiv.style.width = percent + "%";
    }
    if (statusDiv) {
      statusDiv.textContent = upload.current_file || "Обработка...";
    }
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error updating progress indicators:", err, "files");
  }
}

function hideImportProgress() {
  try {
    var progressContainer = document.getElementById("import-progress-container");
    if (progressContainer) {
      progressContainer.remove();
    }
  } catch (err) {}
}

function hidePersistentProgress(uploadId) {
  try {
    var indicator = document.getElementById("persistent-progress-" + uploadId);
    if (indicator) {
      indicator.remove();
      // Recalculate positions of remaining toasts
      recalculateToastPositions();
    }
  } catch (err) {}
}

function recalculateToastPositions() {
  try {
    var indicators = document.querySelectorAll(".persistent-progress-indicator");
    
    indicators.forEach(function(indicator, index) {
      var topOffset = 10 + index * 80; // 80px spacing between indicators
      indicator.style.top = topOffset + "px";
    });
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error recalculating toast positions:", err, "files");
  }
}

function removeToastFromStorage(uploadId) {
  try {
    localStorage.removeItem("upload_" + uploadId);
  } catch (err) {}
}

function cleanupInactiveUploads() {
  try {
    fetch("/api/cleanup-inactive-uploads", {
      method: "POST",
      headers: {
        "X-Requested-With": "XMLHttpRequest",
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.status === "success") {
          if (window.showToast) {
            window.showToast(
              `Очищено неактивных загрузок: ${data.cleaned_count}`,
              "success"
            );
          }
        } else {
          if (window.showToast) {
            window.showToast("Ошибка при очистке загрузок", "error");
          }
        }
      })
      .catch((err) => {
        window.ErrorHandler && window.ErrorHandler.handleError("Error cleaning up uploads:", err, "files");
        if (window.showToast) {
          window.showToast("Ошибка при очистке загрузок", "error");
        }
      });
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError("Error in cleanupInactiveUploads:", err, "files");
  }
}

// Restore upload progress indicators after page reload
function restoreUploadProgressFromStorage() {
  try {
    var keys = Object.keys(localStorage);
    var uploadKeys = keys.filter(function(key) {
      return key.startsWith('upload_');
    });
    
    
    // Check if uploads are still active on server
    if (uploadKeys.length > 0) {
      // First, cleanup inactive uploads on server
      fetch('/api/cleanup-inactive-uploads', {
        method: 'POST',
        credentials: 'include'
      }).catch(function(err) {
      });
      
      fetch('/api/active-uploads-list')
        .then(function(response) {
          return response.json();
        })
        .then(function(data) {
          if (data && data.active_uploads) {
            var activeUploadIds = data.active_uploads.map(function(upload) {
              return upload.id;
            });
            
            // Only restore uploads that are still active on server
            uploadKeys.forEach(function(key) {
              try {
                var uploadInfo = JSON.parse(localStorage.getItem(key));
                if (uploadInfo && uploadInfo.upload_id) {
                  if (activeUploadIds.includes(uploadInfo.upload_id)) {
                    
                    // Restore the progress indicator
                    showPersistentProgressIndicator(
                      uploadInfo.upload_id,
                      uploadInfo.registrator_name,
                      uploadInfo.total_files
                    );
                    
                    // Start monitoring progress
                    monitorUploadProgress(uploadInfo.upload_id, uploadInfo.registrator_name);
                  } else {
                    // Upload is no longer active, remove from localStorage
                    localStorage.removeItem(key);
                  }
                }
              } catch (err) {
                window.ErrorHandler && window.ErrorHandler.handleError('Error restoring upload from localStorage:', key, err, "files");
                // Remove corrupted entry
                localStorage.removeItem(key);
              }
            });
            
            // Recalculate positions after restoring all toasts
            recalculateToastPositions();
          }
        })
        .catch(function(err) {
          window.ErrorHandler && window.ErrorHandler.handleError('Error checking active uploads:', err, "files");
        });
    }
  } catch (err) {
    window.ErrorHandler && window.ErrorHandler.handleError('Error restoring upload progress:', err, "files");
  }
}

// Call restore function when page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', restoreUploadProgressFromStorage);
} else {
  // DOM already loaded
  restoreUploadProgressFromStorage();
}

// Cancel upload function
window.cancelUpload = async function(uploadId) {
  try {
    // Confirm cancellation (async confirm modal)
    const ok = (typeof window.confirm === 'function')
      ? await window.confirm('Вы уверены, что хотите отменить загрузку? Частично загруженные файлы будут удалены.')
      : true;
    if (!ok) return;
    
    // Send cancel request to server
    fetch('/api/cancel-upload/' + uploadId, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      }
    })
      .then(function(response) {
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        return response.json();
      })
      .then(function(data) {
        if (data.success) {
          // Hide progress indicator
          hidePersistentProgress(uploadId);
          
          // Remove from localStorage
          removeToastFromStorage(uploadId);
          
          // Show success toast
          if (window.showToast) {
            window.showToast('Загрузка отменена', 'success');
          }
        } else {
          if (window.showToast) {
            window.showToast('Ошибка при отмене загрузки: ' + (data.error || 'Unknown error'), 'error');
          }
        }
      })
      .catch(function(err) {
        if (window.showToast) {
          window.showToast('Ошибка при отмене загрузки', 'error');
        }
      });
  } catch (err) {
    if (window.showToast) {
      window.showToast('Ошибка при отмене загрузки', 'error');
    }
  }
};

// --- Files search with URL param q= ---
function saveFilesSearch(val) {
  try {
    const url = new URL(window.location.href);
    if (val) url.searchParams.set('q', val); else url.searchParams.delete('q');
    window.history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`);
  } catch(_) {}
}
function getFilesSearch() {
  try { const url = new URL(window.location.href); return url.searchParams.get('q') || ''; } catch(_) { return ''; }
}
function filesDoFilter(q, page) {
  try {
    const input = document.getElementById('searchinp');
    if (typeof q === 'undefined' || q === null) q = (input && input.value ? input.value.trim() : '');
    const table = document.getElementById('maintable');
    const pager = document.getElementById('files-pagination');
    if (!table || !pager) return;
    const url = new URL(window.location);
    const catId = (window.current_category_id != null) ? window.current_category_id : (url.searchParams.get('cat_id'));
    const subId = (window.current_subcategory_id != null) ? window.current_subcategory_id : (url.searchParams.get('sub_id'));
    if (!catId || !subId) return;
    const pageSize = parseInt(url.searchParams.get('page_size') || '10', 10) || 10;
    const nextPage = parseInt(page || '1', 10) || 1;
    if (!q) {
      // empty query -> restore normal pagination
      saveFilesSearch('');
      fetchFilesPage( (function(){ try { return parseInt(url.searchParams.get('page')||'1',10)||1; } catch(_) { return 1; } })(), { catId, subId });
      return;
    }
    // Persist q in URL
    saveFilesSearch(q);
    // Build /files/search request
    const api = new URL('/files/search', window.location.origin);
    api.searchParams.set('q', q);
    api.searchParams.set('cat_id', String(catId));
    api.searchParams.set('sub_id', String(subId));
    api.searchParams.set('page', String(nextPage));
    api.searchParams.set('page_size', String(pageSize));
    fetch(api.toString(), {
      method: 'GET',
      headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json' },
      credentials: 'include'
    }).then(function(r){ return r.json(); }).then(function(data){
      const tbody = table.tBodies && table.tBodies[0];
      if (tbody && typeof data.html === 'string') {
        const searchRow = tbody.querySelector('#search');
        const searchHTML = searchRow ? searchRow.outerHTML : '';
        tbody.innerHTML = searchHTML + data.html;
      }
      const total = parseInt(data.total || 0, 10);
      const pageNum = parseInt(data.page || nextPage || 1, 10);
      const ps = parseInt(data.page_size || pageSize || 10, 10);
      renderFilesPaginationControls(pager, total, pageNum, ps);
      // Save last known pager state for recovery
      window.__filesPagerState = { total: total, page: pageNum, pageSize: ps };
      // Reflect page/page_size in URL together with q
      try {
        const cur = new URL(window.location);
        cur.searchParams.set('page', String(pageNum));
        cur.searchParams.set('page_size', String(ps));
        cur.searchParams.set('q', q);
        window.history.replaceState({}, '', cur.pathname + '?' + cur.searchParams.toString());
      } catch(_) {}
      // Rebind hooks
      setupFilesPaginationClickHandler();
      reinitializeContextMenu();
      if (window.rebindFilesTable) window.rebindFilesTable();
    }).catch(function(err){ window.ErrorHandler && window.ErrorHandler.handleError(err, 'filesDoFilter'); });
  } catch(err) {
    window.ErrorHandler && window.ErrorHandler.handleError(err, 'filesDoFilter');
  }
}
function setupFilesSearch() {
  try {
    const input = document.getElementById('searchinp');
    if (!input) return;
    // Restore input from URL
    const q = getFilesSearch();
    if (q) input.value = q;
    // Debounced input handler
    if (!input._filesSearchBound) {
      input._filesSearchBound = true;
      let t = null;
      input.addEventListener('input', function(){
        if (t) clearTimeout(t);
        t = setTimeout(function(){ filesDoFilter(input.value.trim(), 1); }, 200);
      });
      input.addEventListener('change', function(){ filesDoFilter(input.value.trim(), 1); });
    }
  } catch(_) {}
}
function setupFilesSearchClearButton(){
  try {
    const input = document.getElementById('searchinp');
    if (!input) return;
    const searchbar = input.closest('.searchbar') || document.querySelector('.searchbar');
    if (!searchbar) return;
    const btn = searchbar.querySelector('button[onclick*="searchClean"], button[aria-label*="Очистить"], button[aria-label*="Clear"], button[type="button"], button');
    if (!btn || btn._filesClearBound) return;
    btn._filesClearBound = true;
    try { if (btn.getAttribute('onclick')) btn.removeAttribute('onclick'); } catch(_) {}
    const handler = function(e){
      try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch(_) {}
      // Clear input and dispatch events so listeners react
      input.value = '';
      try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch(_) {}
      try { input.dispatchEvent(new Event('change', { bubbles: true })); } catch(_) {}
      // Remove q from URL but keep cat/sub and page params
      try {
        const url = new URL(window.location.href);
        const page = parseInt(url.searchParams.get('page') || '1', 10) || 1;
        const pageSize = parseInt(url.searchParams.get('page_size') || '10', 10) || 10;
        url.searchParams.delete('q');
        url.searchParams.set('page', String(page));
        url.searchParams.set('page_size', String(pageSize));
        window.history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`);
      } catch(_) {}
      // Restore normal pagination for current category/subcategory
      try {
        const cur = new URL(window.location);
        const catId = (window.current_category_id != null) ? window.current_category_id : (cur.searchParams.get('cat_id'));
        const subId = (window.current_subcategory_id != null) ? window.current_subcategory_id : (cur.searchParams.get('sub_id'));
        const pg = parseInt(cur.searchParams.get('page')||'1',10) || 1;
        fetchFilesPage(pg, { catId, subId });
      } catch(_) { fetchFilesPage(1, {}); }
      return false;
    };
    btn.addEventListener('click', handler, true);
  } catch(_) {}
}
// Delegated Files clear handler (capture) to survive rerenders
(function delegateFilesSearchClear(){
  try {
    if (window.__filesClearDelegated) return;
    window.__filesClearDelegated = true;
    document.addEventListener('click', function(e){
      try {
        const filesSection = document.querySelector('section.files-page, .files-page, section[data-testid="files-section"]');
        if (!filesSection) return;
        const btn = e.target && e.target.closest && e.target.closest('button');
        if (!btn) return;
        const isClear = (btn.getAttribute('aria-label')||'').indexOf('Очистить') !== -1 || (btn.getAttribute('onclick')||'').indexOf('searchClean') !== -1;
        if (!isClear) return;
        const input = filesSection.querySelector('#searchinp');
        if (!input) return;
        e.preventDefault();
        // Clear and dispatch
        input.value = '';
        try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch(_) {}
        try { input.dispatchEvent(new Event('change', { bubbles: true })); } catch(_) {}
        // Remove q and keep paging
        try {
          const url = new URL(window.location.href);
          const page = parseInt(url.searchParams.get('page') || '1', 10) || 1;
          const pageSize = parseInt(url.searchParams.get('page_size') || '10', 10) || 10;
          url.searchParams.delete('q');
          url.searchParams.set('page', String(page));
          url.searchParams.set('page_size', String(pageSize));
          window.history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`);
        } catch(_) {}
        // Restore
        try {
          const cur = new URL(window.location);
          const catId = (window.current_category_id != null) ? window.current_category_id : (cur.searchParams.get('cat_id'));
          const subId = (window.current_subcategory_id != null) ? window.current_subcategory_id : (cur.searchParams.get('sub_id'));
          const pg = parseInt(cur.searchParams.get('page')||'1',10) || 1;
          fetchFilesPage(pg, { catId, subId });
        } catch(_) { fetchFilesPage(1, {}); }
      } catch(_) {}
    }, true);
  } catch(_) {}
})();
// Expose for pager click delegation
window.filesDoFilter = filesDoFilter;
