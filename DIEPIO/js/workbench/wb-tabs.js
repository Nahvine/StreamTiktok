/**
 * WORKBENCH TABS & DRAWER CONTROLLER
 */
window.initWorkbenchTabs = function() {
        // 1. Tab Switching Controller
        const tabBtns = document.querySelectorAll(".test-tab-btn");
        const tabContents = document.querySelectorAll(".test-tab-content");

        tabBtns.forEach(btn => {
          btn.addEventListener("click", () => {
            tabBtns.forEach(b => b.classList.remove("active"));
            tabContents.forEach(c => c.classList.remove("active"));
            btn.classList.add("active");
            const target = document.getElementById(btn.dataset.tab);
            if (target) target.classList.add("active");
          });
        });

        // 2. Collapse / Expand Controller
        const testStudioPanel = document.getElementById("testStudioPanel");
        const togglePanelBtn = document.getElementById("togglePanelBtn");
        const dockDrawerToggleBtn = document.getElementById("dockDrawerToggleBtn");

        window.updateStudioDrawerSync = function() {
          if (!testStudioPanel) return;
          const isCollapsed = testStudioPanel.classList.contains("collapsed");
          if (togglePanelBtn) togglePanelBtn.innerText = isCollapsed ? "Expand" : "Collapse";
          if (dockDrawerToggleBtn) {
            dockDrawerToggleBtn.innerText = isCollapsed ? "☰ Studio" : "✕ Close";
            dockDrawerToggleBtn.classList.toggle("active", !isCollapsed);
          }
        };
        window.updateStudioDrawerSync();

        if (togglePanelBtn) {
          togglePanelBtn.addEventListener("click", () => {
            testStudioPanel.classList.toggle("collapsed");
            window.updateStudioDrawerSync();
          });
        }

};
