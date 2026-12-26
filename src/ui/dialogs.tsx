import { useEffect, useRef, useState, type RefObject } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Box, Check, ChevronDown, Download, Image, Images, LoaderCircle, X } from 'lucide-react'
import { download, type FileKind } from '../studio/export'
import type { Mode } from '../studio/render'
import type { Studio } from '../studio/stage'
import { modes, Menu, type Popover } from './controls'

const files = [
  { kind: 'glb', icon: Box, title: 'نموذج ثلاثي الأبعاد GLB', caption: 'الخامات والهيكل والحركات الست' },
  { kind: 'fbx', icon: Box, title: 'نموذج ثلاثي الأبعاد FBX', caption: 'ملف ثنائي مضمّن الخامات والحركات' },
  { kind: 'gif', icon: Images, title: 'صورة متحركة', caption: 'الحركة الحالية بخلفية رمادية' },
  { kind: 'png', icon: Image, title: 'لقطة ثابتة', caption: 'الإطار الحالي بخلفية شفافة' },
] as const

const steps = [
  'بُني المجسّم بتتبّع حدود الرسم الأمامي وألوانه. الجانبان والظهر تقدير لشكل الأجزاء غير الظاهرة في الصورتين.',
  'توضح خطوط الشبكة كيف تتصل مقاطع كل جزء لتشكيل سطح ثلاثي الأبعاد يحافظ على حدود الرسم.',
  'تتحكم المفاصل في حركة الرأس والأطراف، وتنثني الأكمام والسروال مع المرفقين والركبتين.',
  'يعرض هذا الوضع الحركة بدقة منخفضة لتفحّص حدود الألوان، من دون تغيير النموذج أو خاماته.',
]

const shortcuts = [
  ['تشغيل أو إيقاف', 'Space'], ['إطار بإطار', '← →'], ['تبديل الحركة', '1 - 6'],
  ['إعادة ضبط العرض', 'R'], ['شبكة الأرضية', 'G'], ['ملء الشاشة', 'F'],
]

type Notice = { text: string; status: 'busy' | 'success' | 'error'; progress?: number }
type ExportProps = {
  name: string; studio: RefObject<Studio | null>; menu: Popover; toggle: (target: Popover) => void
}

export function ExportButton({ name, studio, menu, toggle }: ExportProps) {
  const [notice, setNotice] = useState<Notice | null>(null)
  const task = useRef<AbortController | null>(null), timer = useRef<number>(0)
  useEffect(() => () => {
    task.current?.abort()
    window.clearTimeout(timer.current)
  }, [])

  async function save(kind: FileKind) {
    if (!studio.current || task.current) return
    const controller = new AbortController()
    task.current = controller
    toggle(null)
    window.clearTimeout(timer.current)
    const text = `جارٍ تصدير ${kind.toUpperCase()}`
    setNotice({ text, status: 'busy' })
    try {
      await download(kind, name, studio.current.snapshot, progress => {
        if (!controller.signal.aborted) setNotice({ text, status: 'busy', progress })
      }, controller.signal)
      if (!controller.signal.aborted) setNotice({ text: `تم تصدير ${kind.toUpperCase()}`, status: 'success' })
    } catch {
      if (!controller.signal.aborted) setNotice({ text: 'تعذّر تصدير الملف. حاول مرة أخرى.', status: 'error' })
    } finally {
      task.current = null
      if (!controller.signal.aborted) timer.current = window.setTimeout(() => setNotice(null), 3300)
    }
  }

  return <div className="relative" data-menu="export" dir="rtl">
    <button className="export flex items-center justify-center" aria-expanded={menu === 'export'}
      disabled={notice?.status === 'busy'} onClick={() => toggle('export')}>
      <Download size={18}/>تصدير<ChevronDown size={15}/>
    </button>
    <Menu show={menu === 'export'} className="export-menu">
      {files.map(({ kind, title, caption, icon: Icon }) => <button key={kind} onClick={() => void save(kind)}>
        <Icon size={20}/><span className="grow">{title}<small>{caption}</small></span><b>{kind.toUpperCase()}</b>
      </button>)}
    </Menu>
    <AnimatePresence>
      {notice && <motion.div className="notice flex items-center" role="status" initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
        {notice.status === 'busy' ? <LoaderCircle size={17} className="animate-spin"/> : notice.status === 'success' ? <Check size={17}/> : null}
        {notice.text}{notice.progress !== undefined && <span dir="ltr">{Math.round(notice.progress * 100)}%</span>}
        <button onClick={() => { task.current?.abort(); setNotice(null) }} aria-label={notice.status === 'busy' ? 'إلغاء' : 'إغلاق'}><X size={16}/></button>
      </motion.div>}
    </AnimatePresence>
  </div>
}

export function Guide({ ref, onSelect }: { ref: RefObject<HTMLDialogElement | null>; onSelect: (mode: Mode) => void }) {
  return <dialog className="guide" ref={ref} aria-labelledby="guide-heading" onClick={e => {
    if (e.target === ref.current) ref.current.close()
  }}>
    <section>
      <div className="flex items-center justify-between">
        <h2 id="guide-heading">مراحل بناء المجسّم</h2>
        <button className="close" aria-label="إغلاق" onClick={() => ref.current?.close()}><X size={20}/></button>
      </div>
      <ol>
        {modes.map(({ id, label, icon: Icon }, i) => <li key={id}>
          <button onClick={() => { onSelect(id); ref.current?.close() }}>
            <Icon/><span><b>{label}</b>{steps[i]}</span>
          </button>
        </li>)}
      </ol>
      <h3>التحكم والاختصارات</h3>
      <p>اسحب لتدوير الجندي، أو استخدم أداة اليد لتحريك المشهد. قرّب بعجلة الفأرة أو بإصبعين.</p>
      <div className="shortcuts grid grid-cols-2">
        {shortcuts.map(([action, key]) => <div key={key} className="flex items-center justify-between">{action}<kbd dir="ltr">{key}</kbd></div>)}
      </div>
    </section>
  </dialog>
}