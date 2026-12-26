export type Person = {
  id: string
  name: string
  latin: string
  role: 'military' | 'civilian'
  origin: string
  detail: string
  skin: string
  skinShade: string
  hair: string
  hairShade: string
  jacket: string
  jacketShade: string
  pants: string
  pantsShade: string
  accent: string
  outfit: 'field' | 'shirt' | 'hoodie' | 'sweater' | 'jacket' | 'coat'
  headwear: 'helmet' | 'beret' | 'cap' | 'beanie' | 'scarf' | 'none'
  hairStyle: 'crop' | 'sweep' | 'curls' | 'afro' | 'ponytail' | 'bun' | 'short'
  eyes: 'sleepy' | 'open' | 'monolid' | 'soft'
  beard: 'none' | 'mustache' | 'full' | 'stubble'
  glasses?: boolean
  sneakers?: boolean
  original?: boolean
}

export const people: Person[] = [
  {
    id: 'soldier', name: 'الجندي الأصلي', latin: 'Original-Soldier', role: 'military', origin: 'الرسم المرجعي',
    detail: 'القبعة البنية والمعطف والقفازات الأصلية، دون تعديل.', skin: '#fff', skinShade: '#c9c2d2', hair: '#090608', hairShade: '#090608',
    jacket: '#704f2a', jacketShade: '#553621', pants: '#704f2a', pantsShade: '#573820', accent: '#cd5046',
    outfit: 'field', headwear: 'none', hairStyle: 'short', eyes: 'sleepy', beard: 'mustache', original: true,
  },
  {
    id: 'rami', name: 'رامي', latin: 'Rami-Field', role: 'military', origin: 'ملامح عربية',
    detail: 'زي ميداني زيتوني وخوذة مدرّجة وشعر أسود قصير.', skin: '#d7a078', skinShade: '#a97462', hair: '#171317', hairShade: '#080609',
    jacket: '#59623a', jacketShade: '#39412b', pants: '#505935', pantsShade: '#303b28', accent: '#d1a65c',
    outfit: 'field', headwear: 'helmet', hairStyle: 'crop', eyes: 'sleepy', beard: 'stubble',
  },
  {
    id: 'sadeeq', name: 'صدّيق', latin: 'Sadeeq-Desert', role: 'military', origin: 'ملامح أفريقية',
    detail: 'بشرة داكنة وشارب أسود وبيريه وردي وزي صحراوي.', skin: '#704837', skinShade: '#422f30', hair: '#151114', hairShade: '#080609',
    jacket: '#b4925d', jacketShade: '#765f40', pants: '#a98653', pantsShade: '#6c573a', accent: '#8e3936',
    outfit: 'field', headwear: 'beret', hairStyle: 'crop', eyes: 'open', beard: 'mustache',
  },
  {
    id: 'jin', name: 'جين', latin: 'Jin-Navy', role: 'military', origin: 'ملامح شرق آسيوية',
    detail: 'ملامح بعينين ضيقتين وزي كحلي وقبعة بروز أمامي.', skin: '#edc6a1', skinShade: '#b4918b', hair: '#18151a', hairShade: '#080609',
    jacket: '#344b60', jacketShade: '#243345', pants: '#2e4257', pantsShade: '#1f2e3e', accent: '#dfb84c',
    outfit: 'field', headwear: 'cap', hairStyle: 'sweep', eyes: 'monolid', beard: 'none',
  },
  {
    id: 'zoya', name: 'زويا', latin: 'Zoya-Ranger', role: 'military', origin: 'ملامح أوروبية شرقية',
    detail: 'شعر بني مربوط وخوذة زيتونية وردية رمادية.', skin: '#edc3ae', skinShade: '#b78386', hair: '#583d32', hairShade: '#302724',
    jacket: '#667060', jacketShade: '#414c43', pants: '#596557', pantsShade: '#39453c', accent: '#bba77d',
    outfit: 'field', headwear: 'helmet', hairStyle: 'bun', eyes: 'soft', beard: 'none',
  },
  {
    id: 'maya', name: 'مايا', latin: 'Maya-Guard', role: 'military', origin: 'ملامح جنوب آسيوية',
    detail: 'بشرة قمحية وشعر أسود وقبعة خضراء داكنة.', skin: '#b87950', skinShade: '#805448', hair: '#1b1416', hairShade: '#090709',
    jacket: '#415946', jacketShade: '#293b30', pants: '#394e3e', pantsShade: '#26362b', accent: '#c7a85f',
    outfit: 'field', headwear: 'cap', hairStyle: 'bun', eyes: 'soft', beard: 'none',
  },
  {
    id: 'noor', name: 'نور', latin: 'Noor-City', role: 'civilian', origin: 'ملامح عربية',
    detail: 'حجاب عنابي بسيط ومعطف بيج وحذاء رياضي أبيض.', skin: '#dca987', skinShade: '#a3736b', hair: '#21191d', hairShade: '#100b0e',
    jacket: '#c4ab8d', jacketShade: '#917b66', pants: '#40444e', pantsShade: '#292e38', accent: '#783e50',
    outfit: 'coat', headwear: 'scarf', hairStyle: 'bun', eyes: 'soft', beard: 'none', sneakers: true,
  },
  {
    id: 'mateo', name: 'ماتيو', latin: 'Mateo-Denim', role: 'civilian', origin: 'ملامح لاتينية',
    detail: 'شعر أسود مجعّد وسترة دنيم زرقاء وقميص كريمي.', skin: '#c99169', skinShade: '#946554', hair: '#201719', hairShade: '#0e0a0c',
    jacket: '#426b85', jacketShade: '#2e485e', pants: '#333a4a', pantsShade: '#232937', accent: '#e6d7b6',
    outfit: 'jacket', headwear: 'none', hairStyle: 'curls', eyes: 'open', beard: 'stubble', sneakers: true,
  },
  {
    id: 'kenji', name: 'كينجي', latin: 'Kenji-Knit', role: 'civilian', origin: 'ملامح شرق آسيوية',
    detail: 'نظارة سوداء وشعر مستقيم وكنزة صفراء دافئة.', skin: '#eac39f', skinShade: '#ad8d81', hair: '#201a1d', hairShade: '#0d090c',
    jacket: '#c99943', jacketShade: '#8e6c38', pants: '#39414a', pantsShade: '#252c35', accent: '#ece5d4',
    outfit: 'sweater', headwear: 'none', hairStyle: 'sweep', eyes: 'monolid', beard: 'none', glasses: true, sneakers: true,
  },
  {
    id: 'amara', name: 'أمارا', latin: 'Amara-Hoodie', role: 'civilian', origin: 'ملامح أفريقية',
    detail: 'شعر طبيعي كثيف وهودي مرجاني وبنطال أزرق داكن.', skin: '#684331', skinShade: '#3e2a2c', hair: '#181316', hairShade: '#090609',
    jacket: '#b8564e', jacketShade: '#7c3c3c', pants: '#354853', pantsShade: '#26353e', accent: '#d5bba2',
    outfit: 'hoodie', headwear: 'none', hairStyle: 'afro', eyes: 'open', beard: 'none', sneakers: true,
  },
  {
    id: 'freya', name: 'فريا', latin: 'Freya-Coat', role: 'civilian', origin: 'ملامح شمال أوروبية',
    detail: 'شعر نحاسي بذيل جانبي ومعطف أخضر مريح.', skin: '#f0c8b3', skinShade: '#bb8f8e', hair: '#a45835', hairShade: '#673823',
    jacket: '#6c8d75', jacketShade: '#4b6554', pants: '#34383b', pantsShade: '#24292b', accent: '#e3c995',
    outfit: 'coat', headwear: 'none', hairStyle: 'ponytail', eyes: 'soft', beard: 'none', sneakers: true,
  },
  {
    id: 'omar', name: 'عمر', latin: 'Omar-Bomber', role: 'civilian', origin: 'ملامح جنوب آسيوية',
    detail: 'لحية كاملة وقبعة صوف وسترة بنية بنمط بسيط.', skin: '#b87f59', skinShade: '#815746', hair: '#23191a', hairShade: '#0e0a0b',
    jacket: '#8a5941', jacketShade: '#5d3e32', pants: '#33445d', pantsShade: '#253246', accent: '#343035',
    outfit: 'jacket', headwear: 'beanie', hairStyle: 'short', eyes: 'sleepy', beard: 'full', sneakers: true,
  },
]

export const person = (id: string) => people.find(p => p.id === id) ?? people[0]
