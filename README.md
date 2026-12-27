# morning-brief
daily dashboard test

## التحقق قبل النشر (إجباري)

```bash
bash scripts/prepublish.sh
```

- يشغّل `validate-maps.mjs` (سكريبت خالد) على `projects-registry.json` + `projects-map.json`.
- أخطاء حرجة = 0 → مسموح بالنشر. أي خطأ حرج → `exit 1` والنشر ممنوع.
- `projects-registry.json` بيتولّد من `scripts/build-registry.mjs` (سجل المشاريع الـ44 اللي الخريطة بتشاور عليها).
- `apps-map-v3.json` نسخة مطابقة من `projects-map.json` للصفحة الحيّة.
