/**
 * WORKBENCH REAL-TIME STATS COUNTER & LOGGER
 */
window.initWorkbenchLogger = function(game) {
        // 3. Real-Time Stats Counter
        setInterval(() => {
          const statUnit = document.getElementById("statUnitCount");
          const statBullet = document.getElementById("statBulletCount");
          const statShape = document.getElementById("statShapeCount");

          if (statUnit) statUnit.innerText = game.units.filter(u => u.isAlive).length;
          if (statBullet) {
            const count = (game.bullets?.length || 0) + 
                          (game.rockets?.length || 0) + 
                          (game.lasers?.length || 0) + 
                          (game.bombs?.length || 0) + 
                          (game.nukes?.length || 0);
            statBullet.innerText = count;
          }
          if (statShape) statShape.innerText = game.shapes.filter(s => s.isAlive).length;
        }, 150);
};
