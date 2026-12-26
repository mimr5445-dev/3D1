# 3D1 — مجسّم | استوديو تحريك الشخصيات

استوديو ويب تفاعلي ثلاثي الأبعاد لتحويل وإنشاء وتحريك الشخصيات (React + Vite + TypeScript + Tailwind)، بواجهة عربية من اليمين إلى اليسار (RTL).

## المحتوى

- **`src/`** — مصدر التطبيق (مكوّنات الواجهة، نماذج الشخصيات، منطق الاستوديو والأدوات).
- **`src/assets/`** — صور الشخصيات والحركات (walk, run, jump, wave, salute…) والمجسّم `sadeeq.glb`.
- **`public/exports/`** — مخرجات مُصدَّرة (GIF/PNG/GLB).
- **سكربتات مساعدة (`.cjs`)** — أدوات لتوليد الصور المصغّرة (`cast-thumbs.cjs`)، تصحيح FBX (`fbx-debug.cjs`)، استعراض المجسّم (`view-cast.cjs`)، واختبار التصدير (`test-cast-exports.cjs`).

## التشغيل

```bash
npm install
npm run dev      # خادم التطوير
npm run build    # بناء الإنتاج (ملف واحد عبر vite-plugin-singlefile)
npm run preview  # معاينة البناء
```

## ملاحظات

تم دمج هذا المشروع من الأرشيف `3d-character-conversion-workflow-١.zip` المُستخرَج من Google Drive.
