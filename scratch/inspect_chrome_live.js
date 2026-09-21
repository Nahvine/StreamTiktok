const WebSocket = require('ws');

async function main() {
  const res = await fetch('http://localhost:9222/json');
  const targets = await res.json();
  const page = targets.find(t => t.url.includes('8879/test'));
  if (!page) {
    console.error('Page target not found');
    process.exit(1);
  }

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let msgId = 1;

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgId++;
      const handler = (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.id === id) {
          ws.off('message', handler);
          resolve(msg.result);
        }
      };
      ws.on('message', handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  ws.on('open', async () => {
    console.log('Connected to Chrome CDP!');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.enable');

    ws.on('message', (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.method === 'Runtime.consoleAPICalled') {
        console.log('[Chrome Console]', msg.params.type, msg.params.args.map(a => a.value || a.description).join(' '));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        console.error('[Chrome Exception]', msg.params.exceptionDetails.text, msg.params.exceptionDetails.exception?.description);
      }
    });

    // Evaluate test
    console.log('\n--- Evaluating Document State in Chrome ---');
    const state = await send('Runtime.evaluate', {
      expression: `(() => {
        const dock = document.getElementById("streamerDock");
        const likeBtn = document.getElementById("dockLikeBtn");
        const panel = document.getElementById("testStudioPanel");
        return {
          dockExists: !!dock,
          likeBtnExists: !!likeBtn,
          panelCollapsed: panel.classList.contains("collapsed"),
          unitsCount: window.game ? window.game.units.length : -1,
          selectedUnit: !!window.selectedUnit
        };
      })()`,
      returnByValue: true
    });
    console.log('Initial State:', state.result?.value);

    // Click dockLikeBtn
    console.log('\n--- Clicking dockLikeBtn in Chrome ---');
    const likeRes = await send('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.getElementById("dockLikeBtn");
        if (!btn) return "btn not found";
        btn.click();
        return {
          units: window.game.units.length,
          selectedUnitName: window.selectedUnit?.name,
          bullets: window.game.bullets.length
        };
      })()`,
      returnByValue: true
    });
    console.log('After Like Click:', likeRes.result?.value);

    // Click dockClassToggleBtn and then dockClassTank
    console.log('\n--- Clicking dockClassToggleBtn & dockClassTank ---');
    const classRes = await send('Runtime.evaluate', {
      expression: `(() => {
        const toggle = document.getElementById("dockClassToggleBtn");
        toggle.click();
        const popover = document.getElementById("dockClassPopover");
        const popoverHiddenBefore = popover.classList.contains("hidden");
        const tankBtn = document.getElementById("dockClassTank");
        tankBtn.click();
        return {
          popoverHiddenBefore,
          popoverHiddenAfter: popover.classList.contains("hidden"),
          selectedUnitClass: window.selectedUnit?.getClassName(),
          selectedUnitType: window.selectedUnit?.classType
        };
      })()`,
      returnByValue: true
    });
    console.log('After Class Click:', classRes.result?.value);

    // Click dockGiftRose
    console.log('\n--- Clicking dockGiftToggleBtn & dockGiftRose ---');
    const giftRes = await send('Runtime.evaluate', {
      expression: `(() => {
        const toggle = document.getElementById("dockGiftToggleBtn");
        toggle.click();
        const roseBtn = document.getElementById("dockGiftRose");
        roseBtn.click();
        return {
          turretsCount: window.game.turrets?.length,
          turretRange: window.game.turrets?.[0]?.range
        };
      })()`,
      returnByValue: true
    });
    console.log('After Gift Click:', giftRes.result?.value);

    setTimeout(() => {
      ws.close();
      process.exit(0);
    }, 1000);
  });
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
