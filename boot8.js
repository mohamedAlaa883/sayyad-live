/* الصياد — boot: loads the four game parts with retries, then injects p5. */
(async function () {
  var files = ["p1.txt", "p2.txt", "p3.txt", "p4f.txt"];
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function getPart(name, tries) {
    for (var a = 0; a < tries; a++) {
      try {
        var url = name + (a ? "?r=" + Date.now() + "-" + a : "");
        var r = await fetch(url, { cache: "no-store" });
        if (r.ok) { var t = await r.text(); if (t && t.length > 500) return t.replace(/\s+$/, ""); }
      } catch (e) { }
      await sleep(400 * (a + 1));
    }
    throw new Error(name);
  }
  function retryScreen(msg) {
    document.body.innerHTML = "";
    var box = document.createElement("div");
    box.style.cssText = "text-align:center;padding:24px;font-family:system-ui;color:#ffc477";
    box.innerHTML = "<div style='font-size:20px;margin-bottom:8px'>مش قادر يحمّل اللعبة</div><div style='opacity:.7;font-size:13px;margin-bottom:16px'>" + msg + "</div>";
    var b = document.createElement("button");
    b.textContent = "حاول تاني";
    b.setAttribute("aria-label", "حاول تحميل اللعبة مرة أخرى");
    b.style.cssText = "padding:12px 26px;border-radius:14px;border:2px solid #ffd08a99;background:#9a4a1ecc;color:#fff3e0;font-size:16px;font-family:system-ui";
    b.onclick = function () { location.reload(); };
    box.appendChild(b);
    document.body.appendChild(box);
  }
  try {
    var out = [];
    for (var i = 0; i < files.length; i++) out.push(await getPart(files[i], 3));
    var html = out.join("");
    try {
      var r5 = await fetch("p5v16.txt", { cache: "no-store" });
      if (r5.ok) {
        var p5 = (await r5.text()).replace(/\s+$/, "");
        html = html.replace("</body>", p5 + "</body>");
      }
    } catch (e) { }
    html = html.replace("</body>", '<script src="p6.js"><\/script><script src="p7.js"><\/script><script src="p8.js"><\/script><script src="p9.js"><\/script><script src="p10.js"><\/script><script src="p11.js"><\/script><script src="p16.js"><\/script></body>');
    document.open(); document.write(html); document.close();
  } catch (e) {
    retryScreen("خطأ في التحميل: " + e.message);
  }
})();
