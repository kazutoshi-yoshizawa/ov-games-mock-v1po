/* 合言葉の入口（2026-12-28）。「プレイ」のあとに合言葉を聞き、合っていれば写真を開いて試合へ進む。
 * 写真（assets/photos.enc）は合言葉から作った鍵で暗号化してあり、合言葉が合ったときだけ開ける。合言葉そのものは、どのファイルにも書いていない。
 * 合っているかどうかは「暗号が解けたか」で分かる。作り方は tools/encrypt-photos.js。 */
(function () {
  "use strict";
  var ITER = 300000, KEY = "ovme_pass", open = false;
  function norm(s) { return String(s || "").trim().toLowerCase(); }
  /** 合言葉で写真を開く。返すのは Promise<{ id: 写真の URL }>。合言葉がちがえば reject（"wrong"）、仕組みが使えなければ reject（"unsupported"） */
  function unlock(pass) {
    pass = norm(pass);
    if (!pass) return Promise.reject(new Error("wrong"));
    if (!window.crypto || !crypto.subtle || !window.fetch) return Promise.reject(new Error("unsupported"));
    return fetch("assets/photos.enc", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("unsupported");
      return r.arrayBuffer();
    }).then(function (buf) {
      var b = new Uint8Array(buf), salt = b.slice(0, 16), iv = b.slice(16, 28), body = b.slice(28);
      return crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]).then(function (k) {
        return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: ITER, hash: "SHA-256" }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      }).then(function (key) {
        return crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, body).catch(function () { throw new Error("wrong"); });
      });
    }).then(function (plain) {
      var map = JSON.parse(new TextDecoder().decode(plain)), urls = {};
      Object.keys(map).forEach(function (id) {
        var bin = atob(map[id]), a = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
        urls[id] = URL.createObjectURL(new Blob([a], { type: "image/jpeg" }));
      });
      open = true;
      try { sessionStorage.setItem(KEY, pass); } catch (e) { /* 覚えられなくても動く */ }
      return urls;
    });
  }
  window.Gate = {
    isOpen: function () { return open; },
    unlock: unlock,
    /** 同じタブで前に通った合言葉（読み込み直したあと、聞き直さないため） */
    remembered: function () { try { return sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; } }
  };
})();
