/* glb3 — لودر GLB كامل لهيكل عظمى وأنيميشن (three r150+) بدون GLTFLoader
   بيرجّع { root, clips } — root فيه SkinnedMesh جاهز، وclips مصفوفة AnimationClip
   بيتعامل مع: nodes/TRS، meshes، skins (inverseBindMatrices + JOINTS_0/WEIGHTS_0)،
   animations (translation/rotation/scale)، ومواد pbrMetallicRoughness بالألوان. */
(function (global) {
  'use strict';
  var COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  var NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

  function parseGLB(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
    var off = 12, json = null, bin = null;
    while (off + 8 <= buf.byteLength) {
      var len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
      var chunk = buf.slice(off + 8, off + 8 + len);
      if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(chunk));
      else if (type === 0x004E4942) bin = chunk;
      off += 8 + len;
    }
    if (!json) throw new Error('no json chunk');
    return { json: json, bin: bin };
  }

  function makeAccessor(g, bin, i) {
    var a = g.accessors[i], bv = g.bufferViews[a.bufferView];
    var Arr = COMP[a.componentType], n = NUM[a.type];
    var start = (bv.byteOffset || 0) + (a.byteOffset || 0);
    var stride = bv.byteStride || 0;
    var count = a.count, total = count * n;
    if (!stride || stride === n * Arr.BYTES_PER_ELEMENT) {
      return new Arr(bin, start, total);
    }
    var out = new Arr(total), src = new DataView(bin), esz = Arr.BYTES_PER_ELEMENT;
    for (var k = 0; k < count; k++) {
      for (var c = 0; c < n; c++) {
        var o = start + k * stride + c * esz;
        out[k * n + c] = Arr === Float32Array ? src.getFloat32(o, true)
          : Arr === Uint16Array ? src.getUint16(o, true)
            : Arr === Uint32Array ? src.getUint32(o, true)
              : Arr === Uint8Array ? src.getUint8(o)
                : Arr === Int16Array ? src.getInt16(o, true)
                  : src.getInt8(o);
      }
    }
    return out;
  }

  function load(buf, T) {
    var p = parseGLB(buf), g = p.json, bin = p.bin;
    var nodes = g.nodes || [], meshes = g.meshes || [];
    var objs = [], i;

    function nodeObj(idx) {
      var nd = nodes[idx], o = new T.Object3D();
      o.name = nd.name || ('n' + idx);
      if (nd.matrix) {
        var m = new T.Matrix4().fromArray(nd.matrix);
        m.decompose(o.position, o.quaternion, o.scale);
      } else {
        if (nd.translation) o.position.fromArray(nd.translation);
        if (nd.rotation) o.quaternion.fromArray(nd.rotation);
        if (nd.scale) o.scale.fromArray(nd.scale);
      }
      return o;
    }

    /* ١) كل النودز كـObject3D (العضم بتتحول لـBone بعدين لو ظهرت فى skin) */
    for (i = 0; i < nodes.length; i++) objs.push(nodeObj(i));

    /* ٢) علامة الأبناء بس — الربط الحقيقى بعد تحويل العضم (تحت) */
    var isChild = {};
    for (i = 0; i < nodes.length; i++) {
      var ch = nodes[i].children || [];
      for (var c = 0; c < ch.length; c++) isChild[ch[c]] = 1;
    }

    /* ٣) العضم: أى نود مستخدم كـjoint يتحول لـBone */
    var jointSet = {};
    (g.skins || []).forEach(function (sk) { (sk.joints || []).forEach(function (j) { jointSet[j] = 1; }); });
    var boneOf = {};
    for (i = 0; i < nodes.length; i++) {
      if (!jointSet[i]) continue;
      var b = new T.Bone();
      b.name = objs[i].name;
      b.position.copy(objs[i].position); b.quaternion.copy(objs[i].quaternion); b.scale.copy(objs[i].scale);
      boneOf[i] = b;
    }
    function realObj(idx) { return boneOf[idx] || objs[idx]; }

    /* ٣ب) الربط: كل نود يتربط بأبوه الحقيقى (عضم أو Object3D) */
    for (i = 0; i < nodes.length; i++) {
      var ch2 = nodes[i].children || [];
      var parObj = realObj(i);
      for (var c2 = 0; c2 < ch2.length; c2++) parObj.add(realObj(ch2[c2]));
    }

    /* ٤) الهياكل العظمية */
    var skeletons = (g.skins || []).map(function (sk) {
      var bones = (sk.joints || []).map(function (j) { return realObj(j); });
      var inv = [];
      if (sk.inverseBindMatrices !== undefined) {
        var arr = makeAccessor(g, bin, sk.inverseBindMatrices);
        for (var n = 0; n < bones.length; n++) {
          inv.push(new T.Matrix4().fromArray(arr, n * 16));
        }
      } else {
        for (var n2 = 0; n2 < bones.length; n2++) inv.push(new T.Matrix4());
      }
      return new T.Skeleton(bones, inv);
    });

    /* ٥) المواد */
    var mats = (g.materials || []).map(function (m) {
      var q = m.pbrMetallicRoughness || {}, col = q.baseColorFactor || [1, 1, 1, 1];
      var mat = new T.MeshStandardMaterial({
        color: new T.Color(col[0], col[1], col[2]),
        metalness: q.metallicFactor === undefined ? 0 : q.metallicFactor,
        roughness: q.roughnessFactor === undefined ? .85 : q.roughnessFactor,
        side: m.doubleSided ? T.DoubleSide : T.FrontSide,
        vertexColors: false
      });
      mat.name = m.name || '';
      if (m.emissiveFactor) mat.emissive = new T.Color().fromArray(m.emissiveFactor);
      return mat;
    });

    /* ٦) المجسمات */
    var root = new T.Group();
    root.name = 'glbRoot';
    var meshByNode = {};
    for (i = 0; i < nodes.length; i++) {
      var nd = nodes[i];
      if (nd.mesh === undefined) continue;
      var mesh = meshes[nd.mesh];
      var target = realObj(i);
      var built = [];
      for (var mi = 0; mi < (mesh.primitives || []).length; mi++) {
        var prim = mesh.primitives[mi];
        var geo = new T.BufferGeometry();
        var attrs = prim.attributes || {};
        var pos = makeAccessor(g, bin, attrs.POSITION);
        geo.setAttribute('position', new T.BufferAttribute(pos, 3));
        if (attrs.NORMAL !== undefined) geo.setAttribute('normal', new T.BufferAttribute(makeAccessor(g, bin, attrs.NORMAL), 3));
        if (attrs.TEXCOORD_0 !== undefined) geo.setAttribute('uv', new T.BufferAttribute(makeAccessor(g, bin, attrs.TEXCOORD_0), 2));
        if (attrs.COLOR_0 !== undefined) {
          var c0 = makeAccessor(g, bin, attrs.COLOR_0);
          var cN = NUM[g.accessors[attrs.COLOR_0].type];
          geo.setAttribute('color', new T.BufferAttribute(c0, cN));
        }
        if (prim.indices !== undefined) geo.setIndex(new T.BufferAttribute(makeAccessor(g, bin, prim.indices), 1));
        if (!geo.attributes.normal) geo.computeVertexNormals();

        var mat = prim.material !== undefined ? mats[prim.material] : new T.MeshStandardMaterial({ color: 0xbbbbbb });
        var isSkinned = nd.skin !== undefined && attrs.JOINTS_0 !== undefined && skeletons[nd.skin];
        var m2;
        if (isSkinned) {
          var jArr = makeAccessor(g, bin, attrs.JOINTS_0);
          var wArr = makeAccessor(g, bin, attrs.WEIGHTS_0);
          var jType = g.accessors[attrs.JOINTS_0].componentType;
          geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(jArr), 4));
          var wOut = new Float32Array(wArr.length);
          var wAcc = g.accessors[attrs.WEIGHTS_0];
          var wType = wAcc.componentType;
          var wMax = wType === 5121 ? 255 : wType === 5123 ? 65535 : 1;
          var wNorm = wType !== 5126 && (wAcc.normalized !== false);
          for (var wi = 0; wi < wArr.length; wi++) wOut[wi] = wNorm ? wArr[wi] / wMax : wArr[wi];
          for (var vi = 0; vi < wOut.length; vi += 4) {
            var sum = wOut[vi] + wOut[vi + 1] + wOut[vi + 2] + wOut[vi + 3];
            if (sum > 1e-6 && Math.abs(sum - 1) > 1e-3) { wOut[vi] /= sum; wOut[vi + 1] /= sum; wOut[vi + 2] /= sum; wOut[vi + 3] /= sum; }
          }
          geo.setAttribute('skinWeight', new T.Float32BufferAttribute(wOut, 4));
          m2 = new T.SkinnedMesh(geo, mat);
          m2.name = (target.name || 'mesh') + '_sk';
          var bm = new T.Matrix4();
          try { bm.copy(target.matrixWorld); } catch (e) { }
          if (target === objs[i]) bm.identity();
          m2.bind(skeletons[nd.skin], bm);
        } else {
          m2 = new T.Mesh(geo, mat);
          m2.name = (target.name || 'mesh');
        }
        m2.castShadow = true; m2.receiveShadow = true;
        m2.frustumCulled = false;
        built.push(m2);
        meshByNode[i] = built;
      }
      for (var bi = 0; bi < built.length; bi++) target.add(built[bi]);
    }

    /* ٧) الأنيميشن */
    var clips = [];
    (g.animations || []).forEach(function (anim, ai) {
      var tracks = [];
      (anim.channels || []).forEach(function (ch) {
        var s = anim.samplers[ch.sampler];
        var targetNode = ch.target && ch.target.node;
        if (targetNode === undefined) return;
        var obj = realObj(targetNode);
        var path = ch.target.path; /* translation | rotation | scale */
        var prop = path === 'rotation' ? 'quaternion' : path === 'translation' ? 'position' : path === 'scale' ? 'scale' : null;
        if (!prop) return;
        var times = makeAccessor(g, bin, s.input);
        var vals = makeAccessor(g, bin, s.output);
        var tArr = times instanceof Float32Array ? times : new Float32Array(times);
        var vArr = vals instanceof Float32Array ? vals : new Float32Array(vals);
        var name = obj.name + '.' + prop;
        var track = prop === 'quaternion'
          ? new T.QuaternionKeyframeTrack(name, tArr, vArr)
          : new T.VectorKeyframeTrack(name, tArr, vArr);
        if (s.interpolation === 'STEP') track.setInterpolation(T.InterpolateDiscrete);
        else if (s.interpolation === 'CUBICSPLINE') {
          /* CUBICSPLINE: خد القيم الوسطى بس (in/out tangents بين كل قيمة) */
          var cnt = tArr.length, out = new Float32Array(cnt * (vArr.length / (cnt * 3)));
          var comps = vArr.length / (cnt * 3);
          for (var ti = 0; ti < cnt; ti++) {
            for (var ci = 0; ci < comps; ci++) out[ti * comps + ci] = vArr[(ti * 3 + 1) * comps + ci];
          }
          track = prop === 'quaternion' ? new T.QuaternionKeyframeTrack(name, tArr, out) : new T.VectorKeyframeTrack(name, tArr, out);
        }
        tracks.push(track);
      });
      if (tracks.length) {
        var clip = new T.AnimationClip(anim.name || ('anim' + ai), -1, tracks);
        clips.push(clip);
      }
    });

    /* ٨) الجذر: أضف كل النودز اللى مالهاش أب */
    for (i = 0; i < nodes.length; i++) {
      if (!isChild[i]) root.add(realObj(i));
    }
    return { root: root, clips: clips, json: g };
  }

  global.GLB3 = { load: load, parseGLB: parseGLB };
})(typeof window !== 'undefined' ? window : this);
/* p16 — موديلات CC0 حقيقية بأنيميشن (Quaternius animals_pack) بدل الطينى
   بيشتغل لوحده: بيحمّل GLB من CDN عام، بيركّبه على حيوانات اللعبة، وبيشغّل الأنيميشن. */
(function () {
  'use strict';
  if (window.__p16) return; window.__p16 = 1;

  /* الموديلات على استضافتنا أولاً، ولو الملف مش موجود نرجع للنسخة العامة */
  var LOCAL = '';
  var CDN = 'https://cdn.jsdelivr.net/gh/trebeljahr/quaternius-showcase@main/public/glb/animals_pack/';
  /* kind -> {file, h (طول الموديل بالمتر)} */
  /* المقاسات اتظبطت بالتجربة: Box3 بيحسب الهندسة قبل الجلد فبيغلط (الموديل بيطلع أصغر 80 مرة) */
  var MAP = {
    0: { file: 'Deer.glb', local: 'deer_q.glb', s: 0.21 },
    1: { file: 'Fox.glb', local: 'fox.glb', s: 0.14 },
    2: { file: 'Stag.glb', local: 'stag.glb', pb: 'Stag', s: 0.24 },
    3: { file: 'Wolf.glb', local: 'wolf.glb', s: 0.22 },
    9: { file: 'Horse.glb', local: 'horse.glb', pb: 'Horse', s: 0.30 }
  };
  var TPL = {}, loading = {}, mixers = [], dressed = 0;

  function loadOne(file, localName, partBase) {
    localName = localName || file;
    partBase = partBase || localName.replace('.glb', '');
    if (TPL[file]) return Promise.resolve(TPL[file]);
    if (loading[file]) return loading[file];
    /* نسخة مدمجة (الـAPK): الموديلات جوّه التطبيق مش من الشبكة */
    var b64 = (window.SCULTA_GLB_B64 || {})[file];
    if (b64) {
      loading[file] = new Promise(function (res) {
        try {
          var bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
          for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
          TPL[file] = GLB3.load(u8.buffer, T);
          res(TPL[file]);
        } catch (e) { window.__p16err = (window.__p16err || '') + ' b64:' + e.message; res(null); }
      });
      return loading[file];
    }
    function isGLB(b) {
      if (!b || b.byteLength < 12) return false;
      var h = new Uint8Array(b, 0, 4);
      return h[0] === 0x67 && h[1] === 0x6c && h[2] === 0x54 && h[3] === 0x46;
    }
    /* الملفات الكبيرة بتتقسيم جزئين على الاستضافة، فبنجمعهم هنا */
    function grab(url) {
      return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; });
    }
    function joinParts(list) {
      if (!list.length) return null;
      var total = 0, i;
      for (i = 0; i < list.length; i++) total += list[i].byteLength;
      var out = new Uint8Array(total), off = 0;
      for (i = 0; i < list.length; i++) { out.set(new Uint8Array(list[i]), off); off += list[i].byteLength; }
      return out.buffer;
    }
    var base = partBase;
    loading[file] = grab(LOCAL + localName)
      .then(function (b) {
        if (isGLB(b)) return b;
        return Promise.all([grab(LOCAL + base + '_p1.bin'), grab(LOCAL + base + '_p2.bin')])
          .then(function (parts) {
            var joined = joinParts(parts.filter(function (x) { return x; }));
            if (isGLB(joined)) return joined;
            return fetch(CDN + file, { cache: 'force-cache' }).then(function (r) { return r.arrayBuffer(); });
          });
      })
      .then(function (b) {
        var m = GLB3.load(b, T);
        TPL[file] = m; return m;
      })
      .catch(function (e) { window.__p16err = (window.__p16err || '') + ' load:' + file + ':' + e.message; return null; });
    return loading[file];
  }

  /* نسخة من موديل فيه هيكل عظمى: نعمل Skeleton جديد لعظام النسخة */
  function skinnedClone(src) {
    var c = src.clone(true);
    var byName = {}; c.traverse(function (o) { if (o.name) byName[o.name] = o; });
    var srcSkins = []; src.traverse(function (o) { if (o.isSkinnedMesh) srcSkins.push(o); });
    var dstSkins = []; c.traverse(function (o) { if (o.isSkinnedMesh) dstSkins.push(o); });
    for (var i = 0; i < dstSkins.length && i < srcSkins.length; i++) {
      var s = srcSkins[i], d = dstSkins[i];
      var bones = s.skeleton.bones.map(function (b) { return byName[b.name] || b; });
      d.skeleton = new T.Skeleton(bones, s.skeleton.boneInverses);
      d.bindMode = s.bindMode;
    }
    return c;
  }

  function clipsOf(m) {
    var out = {};
    (m.clips || []).forEach(function (c) {
      var k = (c.name || '').split('|').pop().toLowerCase();
      out[k] = c;
    });
    return out;
  }

  function dress(d) {
    var ki = KINDS.indexOf(d.k);
    var spec = MAP[ki];
    if (!spec || !TPL[spec.file] || d.__glb) return false;
    var tpl = TPL[spec.file];
    if (!d._orig) d._orig = d.g.children.slice();
    var root = skinnedClone(tpl.root);
    var wrap = new T.Group();
    wrap.add(root);
    wrap.scale.setScalar(spec.s);
    wrap.position.set(0, 0, 0);
    while (d.g.children.length) d.g.remove(d.g.children[0]);
    d.g.add(wrap);
    try {
      d.g.updateMatrixWorld(true);
      wrap.traverse(function (o) { if (o.isMesh || o.isSkinnedMesh) o.frustumCulled = false; });
    } catch (e) { window.__p16err = (window.__p16err || '') + ' bind:' + e.message; }
    root = wrap;
    d._mod = wrap;
    d.__glb = 1;
    /* أنيميشن */
    var cl = clipsOf(tpl);
    var mx = new T.AnimationMixer(root);
    var act = {};
    ['idle', 'walk', 'gallop', 'eating', 'idle_headlow'].forEach(function (n) {
      if (cl[n]) { act[n] = mx.clipAction(cl[n]); act[n].play(); act[n].setEffectiveWeight(n === 'idle' ? 1 : 0); }
    });
    d.__mx = mx; d.__act = act; d.__cur = 'idle';
    mixers.push(d);
    dressed++;
    return true;
  }

  function pick(d, want) {
    if (!d.__act || d.__cur === want) return;
    var a = d.__act[d.__cur], b = d.__act[want];
    if (!b) return;
    if (a) a.setEffectiveWeight(0);
    b.setEffectiveWeight(1); b.reset().play();
    d.__cur = want;
  }

  var lastPos = new Map();
  function tickMix(dt) {
    for (var i = 0; i < mixers.length; i++) {
      var d = mixers[i];
      if (!d.g || !d.g.parent) continue;
      try {
        d.__mx.update(dt);
        var p = d.g.position, prev = lastPos.get(d);
        var sp = prev ? Math.hypot(p.x - prev.x, p.z - prev.z) / Math.max(dt, 0.001) : 0;
        lastPos.set(d, { x: p.x, z: p.z });
        if (d.dead || d.st === 'dead') pick(d, 'idle');
        else if (sp > 4.5) pick(d, 'gallop');
        else if (sp > 0.35) pick(d, 'walk');
        else pick(d, 'idle');
      } catch (e) { window.__p16err = (window.__p16err || '') + ' mix:' + e.message; }
    }
  }

  function applyAll() {
    try {
      for (var i = 0; i < herd.length; i++) {
        var d = herd[i];
        if (d && d.g && !d.__glb) dress(d);
      }
    } catch (e) { window.__p16err = (window.__p16err || '') + ' apply:' + e.message; }
    window.__p16n = dressed;
  }

  function boot() {
    if (typeof GLB3 === 'undefined' || typeof herd === 'undefined') { setTimeout(boot, 400); return; }
    var specs = Object.keys(MAP).map(function (k) { return MAP[k]; });
    Promise.all(specs.map(function (sp) { return loadOne(sp.file, sp.local, sp.pb); })).then(function () {
      applyAll();
      setInterval(applyAll, 2500);
    });
    var last = performance.now();
    function loop() {
      var t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
      tickMix(dt);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    setInterval(function () { tickMix(0.05); }, 120);
  }
  boot();
})();
