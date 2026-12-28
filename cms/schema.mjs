// SADF 内容模型：服务端校验与浏览器端表单共用同一份定义。
// 只允许纯 JS / 纯数据，不要在这里 import Node 模块。

const today = () => new Date().toISOString().slice(0, 10);
const thisYear = () => new Date().getFullYear();

export const LOG_TAGS = ['试飞', '研发', '组织', '活动', '设备', '其他'];
export const NEWS_CATEGORIES = ['赛事', '测试', '公告', '科普', '实验室', '活动'];
export const AIRCRAFT_CATEGORIES = ['固定翼', '飞翼', '多旋翼'];
export const AIRCRAFT_STATUS = ['在役', '测试中', '已损失', '方案中'];
export const AIRCRAFT_ART = [
  'fixed',
  'racer',
  'multi',
  'flying-wing',
  'glider',
  'ornithopter',
];
export const COMPETITION_KINDS = ['赛事', '里程碑'];
export const COMPETITION_LEVELS = ['国家级', '校级', '队内'];
export const COMPETITION_STATUS = ['已参赛', '已完成', '目标'];

const memberFields = [
  { key: 'name', label: '姓名', type: 'string', required: true },
  { key: 'role', label: '职务 / 身份', type: 'string', required: true },
  { key: 'initials', label: '头像缩写', type: 'string', required: true, help: '2–3 个字母，如 CTX' },
  { key: 'pilot', label: '飞手', type: 'boolean', help: '计入团队页飞手人数' },
  { key: 'focus', label: '负责方向', type: 'string', help: '用 / 分隔，如：总体设计 / 飞手' },
  { key: 'grade', label: '年级', type: 'string' },
  { key: 'note', label: '说明', type: 'text', rows: 3, help: '只写有据可查的事实与时间' },
];

const departmentFields = [
  { key: 'id', label: '锚点 ID', type: 'slug', required: true, help: '用于 /team#id，如 research' },
  { key: 'name', label: '名称', type: 'string', required: true },
  { key: 'nameEn', label: '英文名', type: 'string', required: true },
  {
    key: 'kind',
    label: '类型',
    type: 'select',
    options: ['department', 'group'],
    required: true,
    help: 'department = 部门；group = 小组',
  },
  {
    key: 'parent',
    label: '归属',
    type: 'select',
    options: ['team'],
    required: true,
    help: 'team = 空飞研究社部门 / 小组',
  },
  { key: 'lead', label: '负责人', type: 'string', required: true },
  { key: 'leadLabel', label: '负责人称谓', type: 'string', required: true, help: '如 负责人 / 部长 / 成员' },
  { key: 'deputy', label: '副职', type: 'string' },
  { key: 'tagline', label: '一句话', type: 'string', required: true },
  { key: 'description', label: '介绍', type: 'text', rows: 4, required: true },
  { key: 'duties', label: '职责', type: 'list', help: '一行一条' },
  { key: 'skills', label: '技能标签', type: 'list', help: '一行一条' },
  { key: 'quota', label: '编制说明', type: 'string', required: true },
];

const orgGroupFields = [
  { key: 'name', label: '小组名称', type: 'string', required: true },
  { key: 'nameEn', label: '英文名', type: 'string', required: true },
  { key: 'members', label: '成员', type: 'list', help: '一行一个名字' },
  { key: 'note', label: '说明', type: 'string' },
];

export const collections = {
  log: {
    key: 'log',
    label: '历史日志',
    en: 'LOGBOOK',
    icon: '▤',
    kind: 'array',
    file: 'src/content/log.json',
    hint: '编年记录。保存时会按日期升序自动排列，同一天保持你当前的顺序。',
    addLabel: '新增记录',
    title: (item) => item.text || '（空记录）',
    subtitle: (item) => `${item.date || '未填日期'} · ${item.tag || '未分类'}${item.milestone ? ' · 里程碑' : ''}`,
    badges: (item) => [item.date || '未填日期', item.tag || '未分类', item.milestone ? '里程碑' : null].filter(Boolean),
    sections: [
      { title: '日志内容', description: '保持原始日志口吻：时间 + 发生了什么。', keys: ['text'] },
      { title: '归档信息', description: '日期、分类与里程碑标记；保存后按日期自动排序。', keys: ['date', 'tag', 'milestone'] },
    ],
    preview: () => '/news#chronicle',
    sortOnSave: (items) =>
      [...items].sort((a, b) => String(a.date).localeCompare(String(b.date))),
    make: () => ({ date: today(), tag: '其他', text: '', milestone: false }),
    fields: [
      { key: 'date', label: '日期', type: 'date', required: true },
      { key: 'tag', label: '分类', type: 'select', options: LOG_TAGS, required: true },
      {
        key: 'text',
        label: '内容',
        type: 'text',
        rows: 4,
        required: true,
        help: '保持原始日志口吻：时间 + 发生了什么。',
      },
      {
        key: 'milestone',
        label: '标记为里程碑',
        type: 'boolean',
        help: '里程碑会在时间线与统计中突出显示。',
      },
    ],
  },

  news: {
    key: 'news',
    label: '文章',
    en: 'ARTICLES',
    icon: '✎',
    kind: 'array',
    file: 'src/content/news.json',
    hint: '每篇文章生成一个详情页 /news/<slug>。正文支持 Markdown，推荐点「Typora 模式」分栏实时预览。',
    addLabel: '新增文章',
    title: (item) => item.title || '（未命名文章）',
    subtitle: (item) => `${item.date || '未填日期'} · ${item.category || '未分类'} · ${item.author || '未署名'}`,
    badges: (item) => [item.category || '未分类', item.date || '未填日期', item.featured ? '首页推荐' : null].filter(Boolean),
    sections: [
      { title: '文章信息', description: '标题与摘要会出现在列表、分享卡片和搜索结果中。', keys: ['title', 'excerpt'] },
      { title: '正文内容', description: 'Markdown 正文与图注；推荐使用 Typora 模式分栏实时预览。', keys: ['body', 'gallery'] },
      { title: '发布设置', description: '链接标识、日期、分类、署名与阅读时长。', keys: ['slug', 'date', 'category', 'author', 'readingTime', 'featured'] },
    ],
    preview: (item) => (item.slug ? `/news/${item.slug}` : '/news'),
    sortOnSave: (items) =>
      [...items].sort((a, b) => String(b.date).localeCompare(String(a.date))),
    make: () => ({
      slug: `${today()}-new-post`,
      title: '',
      excerpt: '',
      date: today(),
      category: '测试',
      author: '运营部',
      readingTime: '4 min',
      body: [''],
      gallery: [],
    }),
    fields: [
      {
        key: 'slug',
        label: '链接标识',
        type: 'slug',
        required: true,
        wide: true,
        help: '小写字母、数字与连字符；生成 /news/<slug>，发布后尽量不要改。',
      },
      { key: 'title', label: '标题', type: 'string', required: true },
      { key: 'excerpt', label: '摘要', type: 'text', rows: 3, required: true, help: '列表页与分享卡片用这一段。' },
      { key: 'date', label: '日期', type: 'date', required: true },
      { key: 'category', label: '分类', type: 'select', options: NEWS_CATEGORIES, required: true },
      { key: 'author', label: '署名', type: 'string', required: true, help: '如 运营部 / 研发部 / 空指部' },
      { key: 'readingTime', label: '阅读时长', type: 'string', help: '如 4 min' },
      { key: 'featured', label: '首页推荐', type: 'boolean' },
      {
        key: 'body',
        label: '正文',
        type: 'paragraphs',
        required: true,
        help: '每段之间空一行；支持 Markdown 标题、强调、引用、列表、链接与代码块，推荐使用 Typora 模式编辑。',
      },
      {
        key: 'gallery',
        label: '图注',
        type: 'list',
        help: '一行一条；当前版式用蓝图示意图 + 图注占位，照片补录后替换。',
      },
    ],
  },

  aircraft: {
    key: 'aircraft',
    label: '机型档案',
    en: 'AIRFRAMES',
    icon: '✈',
    kind: 'array',
    file: 'src/content/aircraft.json',
    hint: '每架飞机生成详情页 /aircraft/<slug>。顺序决定列表展示顺序，可用 ↑ ↓ 调整。',
    addLabel: '新增机型',
    title: (item) => `${item.code || '未编号'} · ${item.name || '未命名'}`,
    subtitle: (item) => `${item.category || '未分类'} · ${item.status || '未填状态'} · ${item.year || ''}`,
    badges: (item) => [item.category || '未分类', item.status || '未填状态', item.year ? String(item.year) : null, item.code || null].filter(Boolean),
    sections: [
      { title: '基本信息', description: '型号、名称、定位与详情页首屏文案。', keys: ['name', 'code', 'nameEn', 'slug', 'category', 'status', 'year', 'art', 'role', 'tagline', 'summary'] },
      { title: '设计资料', description: '设计要点、设计复盘、参数表与试飞记录。', keys: ['highlights', 'story', 'specs', 'flightLog'] },
    ],
    preview: (item) => (item.slug ? `/aircraft/${item.slug}` : '/aircraft'),
    sortOnSave: null,
    make: () => ({
      slug: '',
      code: '',
      name: '',
      nameEn: '',
      category: '固定翼',
      role: '',
      status: '方案中',
      year: thisYear(),
      tagline: '',
      summary: '',
      art: 'fixed',
      specs: [],
      highlights: [],
      story: [],
      flightLog: [],
    }),
    fields: [
      { key: 'slug', label: '链接标识', type: 'slug', required: true, help: '如 kf-3-wing，生成 /aircraft/<slug>' },
      { key: 'code', label: '型号', type: 'string', required: true, help: '如 KF-3WING' },
      { key: 'name', label: '中文名', type: 'string', required: true },
      { key: 'nameEn', label: '英文名', type: 'string' },
      { key: 'category', label: '类别', type: 'select', options: AIRCRAFT_CATEGORIES, required: true },
      { key: 'status', label: '状态', type: 'select', options: AIRCRAFT_STATUS, required: true },
      { key: 'year', label: '年份', type: 'number', required: true },
      { key: 'role', label: '定位', type: 'string', required: true, help: '一句话说明它是什么，如 飞翼布局验证机' },
      { key: 'tagline', label: '标题句', type: 'string', required: true, help: '详情页大标题下的一句话' },
      { key: 'summary', label: '摘要', type: 'text', rows: 3, required: true },
      { key: 'art', label: '示意图', type: 'select', options: AIRCRAFT_ART, wide: true, help: '蓝图 SVG 的机型轮廓' },
      { key: 'specs', label: '参数表', type: 'objects', itemName: '参数', fields: [
        { key: 'label', label: '名称', type: 'string', required: true },
        { key: 'value', label: '数值', type: 'string', required: true },
        { key: 'note', label: '单位 / 备注', type: 'string' },
      ] },
      { key: 'highlights', label: '设计要点', type: 'objects', itemName: '要点', fields: [
        { key: 'title', label: '小标题', type: 'string', required: true },
        { key: 'text', label: '说明', type: 'text', rows: 3, required: true },
      ] },
      { key: 'story', label: '设计复盘', type: 'paragraphs', help: '每段之间空一行；支持 Markdown，推荐使用 Typora 模式编辑。' },
      { key: 'flightLog', label: '试飞记录', type: 'objects', itemName: '记录', fields: [
        { key: 'label', label: '节点', type: 'string', required: true },
        { key: 'value', label: '内容', type: 'string', required: true },
      ] },
    ],
  },

  competitions: {
    key: 'competitions',
    label: '赛事与里程碑',
    en: 'RACES',
    icon: '◎',
    kind: 'array',
    file: 'src/content/competitions.json',
    hint: '保存时按日期倒序排列；日期可以是 2027 赛季这样的文字。',
    addLabel: '新增条目',
    title: (item) => item.name || '（未命名条目）',
    subtitle: (item) => `${item.date || ''} · ${item.kind || ''} · ${item.level || ''} · ${item.status || ''}`,
    badges: (item) => [item.kind || '未分类', item.level || '未分级', item.status || '未填状态', item.date || null].filter(Boolean),
    sections: [
      { title: '赛事 / 里程碑', description: '名称、短名与说明。', keys: ['name', 'short', 'note'] },
      { title: '分类与时间', description: '年份、日期、类型、级别与当前状态。', keys: ['year', 'date', 'kind', 'level', 'status'] },
      { title: '任务关键词', description: '展示在卡片与详情中的任务标签。', keys: ['tasks'] },
    ],
    preview: () => '/competitions',
    sortOnSave: (items) =>
      [...items].sort((a, b) => String(b.date).localeCompare(String(a.date))),
    make: () => ({
      year: thisYear(),
      date: `${thisYear()}.01.01`,
      kind: '里程碑',
      level: '校级',
      status: '已完成',
      name: '',
      short: '',
      tasks: [],
      note: '',
    }),
    fields: [
      { key: 'year', label: '年份', type: 'number', required: true },
      { key: 'date', label: '日期 / 赛季', type: 'string', required: true, help: '如 2026.10.20 或 2027 赛季' },
      { key: 'kind', label: '类型', type: 'select', options: COMPETITION_KINDS, required: true },
      { key: 'level', label: '级别', type: 'select', options: COMPETITION_LEVELS, required: true },
      { key: 'status', label: '状态', type: 'select', options: COMPETITION_STATUS, required: true },
      { key: 'name', label: '名称', type: 'string', required: true },
      { key: 'short', label: '短名', type: 'string', required: true, help: '卡片与小标签上使用' },
      { key: 'tasks', label: '任务 / 关键词', type: 'list', help: '一行一条' },
      { key: 'note', label: '说明', type: 'text', rows: 4, required: true },
    ],
  },

  members: {
    key: 'members',
    label: '团队与组织',
    en: 'TEAM',
    icon: '◇',
    kind: 'object',
    file: 'src/content/members.json',
    hint: '组织架构图、核心成员、部门与小组、外援共用这一份数据。',
    sections: [
      { title: '组织架构', description: '团队页顶部“空飞研究社，一套人马”的组织卡片与社长信息。', keys: ['org'] },
      { title: '核心成员', description: '团队页核心成员卡片；打开“飞手”会计入团队页飞手人数。', keys: ['leadership'] },
      { title: '部门与小组', description: '招新与团队页共用的部门 / 小组档案。', keys: ['departments'] },
      { title: '外援、支持与曾任', description: '外援与支持者名单。', keys: ['supporters'] },
    ],
    preview: () => '/team',
    fields: [
      {
        key: 'org',
        label: '组织架构图',
        type: 'object',
        sections: [{ title: '空飞研究社', keys: ['team'] }],
        fields: [
          {
            key: 'team',
            label: '空飞研究社',
            type: 'object',
            sections: [
              { title: '基本信息', keys: ['name', 'nameEn', 'captain', 'note'] },
              { title: '小组', keys: ['groups'] },
            ],
            fields: [
              { key: 'name', label: '名称', type: 'string', required: true },
              { key: 'nameEn', label: '英文名', type: 'string' },
              { key: 'note', label: '说明', type: 'string' },
              { key: 'captain', label: '社长', type: 'string', required: true },
              { key: 'groups', label: '小组', type: 'objects', itemName: '小组', fields: orgGroupFields },
            ],
          },
        ],
      },
      { key: 'leadership', label: '核心成员', type: 'objects', itemName: '成员', fields: memberFields },
      { key: 'departments', label: '部门与小组', type: 'objects', itemName: '部门 / 小组', fields: departmentFields },
      { key: 'supporters', label: '外援、支持与曾任', type: 'objects', itemName: '成员', fields: memberFields },
    ],
  },

  site: {
    key: 'site',
    label: '站点设置',
    en: 'SETTINGS',
    icon: '⚙',
    kind: 'object',
    file: 'src/content/site.json',
    hint: '品牌名称、使命、联系方式与导航。统计数字由日志 / 机型 / 部门数量自动计算。',
    sections: [
      { title: '品牌与介绍', description: '站点名称、简介、使命与 SEO 信息。', keys: ['site'] },
      { title: '导航', description: '顶部与底部导航链接。', keys: ['nav'] },
      { title: '关键词', description: '首页跑马灯与 SEO 关键词。', keys: ['keywords'] },
    ],
    preview: () => '/',
    fields: [
      {
        key: 'site',
        label: '基本信息',
        type: 'object',
        required: true,
        sections: [
          { title: '品牌标识', keys: ['name', 'fullName', 'fullNameEn', 'clubName', 'teamName', 'school', 'founded'] },
          { title: '介绍与使命', keys: ['shortDesc', 'mission', 'missionNote', 'description'] },
          { title: '联系方式与地点', keys: ['email', 'emailNote', 'qqGroup', 'location', 'locationNote', 'icp'] },
          { title: '站内链接', keys: ['socials'] },
        ],
        fields: [
          { key: 'name', label: '简称', type: 'string', required: true },
          { key: 'fullName', label: '全称', type: 'string', required: true },
          { key: 'fullNameEn', label: '英文全称', type: 'string' },
          { key: 'clubName', label: '社团简称', type: 'string' },
          { key: 'teamName', label: '研究社名称', type: 'string' },
          { key: 'school', label: '学校', type: 'string', required: true },
          { key: 'shortDesc', label: '一句话介绍', type: 'text', rows: 3, required: true },
          { key: 'mission', label: '使命', type: 'text', rows: 3, help: '首页与关于页引用的那句话' },
          { key: 'missionNote', label: '使命注解', type: 'string' },
          { key: 'description', label: 'SEO 描述', type: 'text', rows: 4 },
          { key: 'founded', label: '成立年份', type: 'number', required: true },
          { key: 'email', label: '邮箱', type: 'string' },
          { key: 'emailNote', label: '邮箱说明', type: 'string' },
          { key: 'qqGroup', label: 'QQ 群', type: 'string' },
          { key: 'location', label: '地点', type: 'string' },
          { key: 'locationNote', label: '地点说明', type: 'string' },
          { key: 'icp', label: '备案号', type: 'string', help: '部署到大陆服务器后填写，否则留空' },
          { key: 'socials', label: '站内链接', type: 'objects', itemName: '链接', fields: [
            { key: 'label', label: '名称', type: 'string', required: true },
            { key: 'href', label: '链接', type: 'string', required: true },
          ] },
        ],
      },
      { key: 'nav', label: '导航', type: 'objects', itemName: '导航项', fields: [
        { key: 'label', label: '中文', type: 'string', required: true },
        { key: 'en', label: '英文', type: 'string', required: true },
        { key: 'href', label: '链接', type: 'string', required: true },
      ] },
      { key: 'keywords', label: '关键词', type: 'list', help: '一行一个' },
    ],
  },
};

export const collectionOrder = ['log', 'news', 'aircraft', 'competitions', 'members', 'site'];

export const getCollection = (key) => collections[key] ?? null;

export function emptyFromFields(fields) {
  const value = {};
  for (const field of fields) {
    if (field.type === 'objects') value[field.key] = [];
    else if (field.type === 'object') value[field.key] = emptyFromFields(field.fields);
    else if (field.type === 'list' || field.type === 'paragraphs') value[field.key] = [];
    else if (field.type === 'boolean') value[field.key] = false;
    else if (field.type === 'number' || field.type === 'hue') value[field.key] = 0;
    else if (field.type === 'select') value[field.key] = field.options?.[0] ?? '';
    else value[field.key] = '';
  }
  return value;
}

const isFilled = (value) => {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null;
};

export function validateFields(fields, value, path, errors) {
  const at = path ? `${path} / ` : '';
  for (const field of fields) {
    const v = value?.[field.key];
    if (field.required && !isFilled(v)) {
      errors.push(`${at}${field.label} 不能为空`);
      continue;
    }
    if (v === undefined || v === null) continue;
    switch (field.type) {
      case 'select':
        if (v && !field.options.includes(v)) errors.push(`${at}${field.label} 的取值不在允许范围内`);
        break;
      case 'number':
      case 'hue':
        if (typeof v !== 'number' || Number.isNaN(v)) errors.push(`${at}${field.label} 必须是数字`);
        else if (field.type === 'hue' && (v < 0 || v > 360)) errors.push(`${at}${field.label} 必须在 0–360 之间`);
        break;
      case 'boolean':
        if (typeof v !== 'boolean') errors.push(`${at}${field.label} 必须是开关值`);
        break;
      case 'list':
      case 'paragraphs':
        if (!Array.isArray(v) || v.some((s) => typeof s !== 'string')) {
          errors.push(`${at}${field.label} 必须是文本列表`);
        }
        break;
      case 'objects':
        if (!Array.isArray(v)) {
          errors.push(`${at}${field.label} 必须是列表`);
        } else {
          v.forEach((row, i) => validateFields(field.fields, row, `${path ? `${path} / ` : ''}${field.label} ${i + 1}`, errors));
        }
        break;
      case 'object':
        if (typeof v !== 'object' || Array.isArray(v)) {
          errors.push(`${at}${field.label} 必须是对象`);
        } else {
          validateFields(field.fields, v, path ? `${path} / ${field.label}` : field.label, errors);
        }
        break;
      default:
        if (typeof v !== 'string') errors.push(`${at}${field.label} 必须是文本`);
    }
  }
}

export function validateData(key, data) {
  const col = getCollection(key);
  if (!col) return [`未知的内容分类：${key}`];
  const errors = [];
  if (col.kind === 'array') {
    if (!Array.isArray(data)) return ['数据格式应为列表'];
    data.forEach((item, i) => {
      validateFields(col.fields, item, `${col.label} ${i + 1}`, errors);
    });
    if (col.fields.some((f) => f.key === 'slug')) {
      const seen = new Map();
      data.forEach((item) => {
        const slug = String(item?.slug ?? '').trim();
        if (!slug) return;
        if (seen.has(slug)) errors.push(`链接标识重复：${slug}`);
        seen.set(slug, true);
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
          errors.push(`链接标识「${slug}」只能使用小写字母、数字与连字符`);
        }
      });
    }
  } else {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return ['数据格式应为对象'];
    validateFields(col.fields, data, '', errors);
  }
  return errors;
}
