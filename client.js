/**
 * DSH Diet — Client (Web) half.
 *
 * One sidebar entry and one main panel. The panel renders the whole feature:
 * the monthly check-in calendar, the running totals, the weight editor, the
 * trend chart, and the weight history. All data comes from the Host half's
 * `/api/diet` route; nothing is derived from the session log.
 *
 * @module dsh-diet/client
 */
window.__ModuleLoader__.load({
  id: 'dsh-diet',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } = React

    /* ------------------------------------------------------------ copy */

    const DICT = {
      zh: {
        'entry.label': '自律减肥',
        'page.slogan': '小步前进，持久改变。',
        'page.intro': '今日打卡，也可补记历史打卡与体重。',
        'stats.total': '累计打卡',
        'stats.month': '本月打卡',
        'stats.monthOther': '所选月份',
        'stats.unit': '天',
        'stats.unitOne': '天',
        'calendar.title': '打卡日历',
        'calendar.prev': '上个月',
        'calendar.next': '下个月',
        'calendar.back': '返回本月',
        'calendar.legend.checked': '已打卡',
        'calendar.legend.today': '今天',
        'calendar.legend.future': '未来',
        'calendar.day.checked': '{date}，已打卡',
        'calendar.day.today': '{date}，今天',
        'calendar.day.todayChecked': '{date}，今天，已打卡',
        'calendar.day.future': '{date}，未来日期',
        'calendar.day.normal': '{date}',
        'weekday.mon': '一',
        'weekday.tue': '二',
        'weekday.wed': '三',
        'weekday.thu': '四',
        'weekday.fri': '五',
        'weekday.sat': '六',
        'weekday.sun': '日',
        'checkin.button': '今日打卡',
        'checkin.done': '今日已打卡',
        'checkin.undo': '撤销今日打卡',
        'checkin.confirm': '确认撤销今天的打卡？',
        'checkin.confirmYes': '确认撤销',
        'checkin.cancel': '取消',
        'checkin.busy': '正在保存…',
        'checkin.hint': '漏打卡不会清零，累计天数一直保留。',
        'checkin.backfillDate': '补打卡日期',
        'checkin.backfill': '补打卡',
        'checkin.backfillSaved': '已补记 {date} 的打卡。',
        'checkin.backfillExists': '这一天已经打过卡。',
        'checkin.backfillInvalid': '请选择今天以前的有效日期。',
        'checkin.error': '操作失败，请重试。',
        'goal.title': '体重目标',
        'goal.intro': '从已有记录带入起点，跟踪每一次变化。',
        'goal.create': '设置目标',
        'goal.edit': '编辑目标',
        'goal.new': '设置新目标',
        'goal.save': '保存目标',
        'goal.remove': '移除目标',
        'goal.confirm': '仅移除目标，保留所有体重记录。',
        'goal.start': '初始体重',
        'goal.current': '当前体重',
        'goal.target': '目标体重',
        'goal.basis': '计算依据',
        'goal.latest': '最新记录',
        'goal.import': '带入最早记录',
        'goal.hint': '起点可手动修改，保存后不会随补录改变。',
        'goal.wait': '等待记录体重',
        'goal.lost': '已减 {n} kg',
        'goal.gained': '已增 {n} kg',
        'goal.same': '与起点持平',
        'goal.left': '距目标 {n} kg',
        'goal.done': '目标已达成',
        'goal.line': '目标',
        'goal.toggle': '显示或隐藏目标参考线',
        'goal.invalid': '请填写两个不同的正数，最多保留一位小数。',
        'goal.conflict': '目标已在其他窗口变更，请取消后重新编辑。',
        'goal.error': '未能更新目标，请重试。',
        'goal.warning': '已有目标格式无效，请重新设置。体重记录不受影响。',
        'goal.restart': '请完全退出并重新打开 DeepSeek Harness，以启用体重目标。',
        'weight.title': '体重趋势',
        'weight.range.7': '7 天',
        'weight.range.30': '30 天',
        'weight.range.90': '90 天',
        'weight.range.all': '全部',
        'weight.latest': '最近记录',
        'weight.none': '暂无体重记录',
        'weight.draft': '已恢复未保存的草稿。',
        'weight.rangeEmpty': '这个区间还没有记录，可以切换区间或选择日期补录。',
        'weight.todayLabel': '今日体重',
        'weight.pastLabel': '当日体重',
        'weight.dateLabel': '记录日期',
        'weight.dateInvalid': '请选择今天或以前的有效日期。',
        'weight.placeholder': '0.0',
        'weight.unit': 'kg',
        'weight.save': '保存记录',
        'weight.morning': '早上',
        'weight.evening': '晚上',
        'weight.period': '记录时段',
        'weight.restart': '旧版后台仍在运行。原记录显示在「晚上」。请完全退出并重新打开 DeepSeek Harness 后再修改体重。',
        'weight.edit': '编辑',
        'weight.update': '更新记录',
        'weight.conflict': '该时段的记录已在其他窗口更改，请载入最新记录后再编辑。',
        'weight.loadLatest': '载入最新记录',
        'weight.deleted': '已删除 {date} 的体重记录。',
        'weight.saving': '正在保存…',
        'weight.saved': '已保存 {date} 的体重记录。',
        'weight.empty': '请先输入体重',
        'weight.invalid': '请输入有效的体重（kg）',
        'weight.decimals': '最多保留一位小数',
        'weight.saveError': '保存失败，请重试，输入已保留。',
        'weight.history': '查看早晚记录',
        'weight.historyHide': '收起历史',
        'weight.historyEmpty': '暂无历史记录',
        'weight.delete': '删除',
        'weight.deleteConfirm': '删除 {date} 的 {value} kg 记录？',
        'weight.deleteYes': '确认删除',
        'weight.deleteError': '删除失败，请重试。',
        'chart.caption': '早晚分别连线，悬停或聚焦数据点可对比当天记录。',
        'chart.aria': '体重趋势图',
        'chart.point': '{date}，{value} kg',
        'chart.empty': '暂无体重记录，可在下方补录。',
        'data.recovered': '已从备份恢复数据文件。',
        'data.dropped': '已忽略 {n} 条无效记录。',
        'data.duplicate': '已合并 {n} 条重复记录。',
        'data.migrated': '旧版打卡数据已迁移。',
        'data.corrupt': '数据文件损坏，原始内容已保留：{file}',
        'data.unsupported': '数据版本比插件新，请先升级插件。',
        'data.io': '读写本地数据失败，请检查文件权限。',
        'state.loading': '正在读取数据…',
        'state.error': '暂时无法读取数据。',
        'state.retry': '重试',
        'footer.local': '本地保存 · 不联网',
      },
      en: {
        'entry.label': 'DSH Diet',
        'page.slogan': 'Small steps, lasting change.',
        'page.intro': 'Check in today or add past check-ins and weight records.',
        'stats.total': 'Total check-ins',
        'stats.month': 'This month',
        'stats.monthOther': 'Selected month',
        'stats.unit': 'days',
        'stats.unitOne': 'day',
        'calendar.title': 'Check-in calendar',
        'calendar.prev': 'Previous month',
        'calendar.next': 'Next month',
        'calendar.back': 'Back to this month',
        'calendar.legend.checked': 'Checked in',
        'calendar.legend.today': 'Today',
        'calendar.legend.future': 'Future',
        'calendar.day.checked': '{date}, checked in',
        'calendar.day.today': '{date}, today',
        'calendar.day.todayChecked': '{date}, today, checked in',
        'calendar.day.future': '{date}, future date',
        'calendar.day.normal': '{date}',
        'weekday.mon': 'Mon',
        'weekday.tue': 'Tue',
        'weekday.wed': 'Wed',
        'weekday.thu': 'Thu',
        'weekday.fri': 'Fri',
        'weekday.sat': 'Sat',
        'weekday.sun': 'Sun',
        'checkin.button': 'Check in for today',
        'checkin.done': 'Checked in today',
        'checkin.undo': 'Undo today’s check-in',
        'checkin.confirm': 'Undo today’s check-in?',
        'checkin.confirmYes': 'Undo',
        'checkin.cancel': 'Cancel',
        'checkin.busy': 'Saving…',
        'checkin.hint': 'Missed days never reset your total.',
        'checkin.backfillDate': 'Past check-in date',
        'checkin.backfill': 'Add past check-in',
        'checkin.backfillSaved': 'Checked in for {date}.',
        'checkin.backfillExists': 'Already checked in on that date.',
        'checkin.backfillInvalid': 'Choose a valid date before today.',
        'checkin.error': 'Could not save. Try again.',
        'goal.title': 'Weight goal',
        'goal.intro': 'Start from a saved measurement and track your progress.',
        'goal.create': 'Set goal',
        'goal.edit': 'Edit goal',
        'goal.new': 'Set new goal',
        'goal.save': 'Save goal',
        'goal.remove': 'Remove goal',
        'goal.confirm': 'Remove the goal and keep all weight records?',
        'goal.start': 'Starting weight',
        'goal.current': 'Current weight',
        'goal.target': 'Target weight',
        'goal.basis': 'Track by',
        'goal.latest': 'Latest record',
        'goal.import': 'Use earliest record',
        'goal.hint': 'You can edit the starting weight. Adding past records won’t change it after saving.',
        'goal.wait': 'Waiting for a measurement',
        'goal.lost': 'Lost {n} kg',
        'goal.gained': 'Gained {n} kg',
        'goal.same': 'At starting weight',
        'goal.left': '{n} kg to go',
        'goal.done': 'Goal reached',
        'goal.line': 'Goal',
        'goal.toggle': 'Show or hide the target line',
        'goal.invalid': 'Enter two different positive weights, with at most one decimal place.',
        'goal.conflict': 'The goal changed in another window. Cancel and reopen the editor.',
        'goal.error': 'Could not update your goal. Please try again.',
        'goal.warning': 'Your saved goal is invalid. Set a new one. Weight records are unaffected.',
        'goal.restart': 'Quit and reopen DeepSeek Harness to enable weight goals.',
        'weight.title': 'Weight trend',
        'weight.range.7': '7 days',
        'weight.range.30': '30 days',
        'weight.range.90': '90 days',
        'weight.range.all': 'All',
        'weight.latest': 'Latest',
        'weight.none': 'No weight records yet',
        'weight.draft': 'Restored your unsaved draft.',
        'weight.rangeEmpty': 'No records in this range. Try another range or choose a date to add one.',
        'weight.todayLabel': "Today's weight",
        'weight.pastLabel': 'Weight on selected date',
        'weight.dateLabel': 'Record date',
        'weight.dateInvalid': 'Choose a valid date on or before today.',
        'weight.placeholder': '0.0',
        'weight.unit': 'kg',
        'weight.save': 'Save record',
        'weight.morning': 'Morning',
        'weight.evening': 'Evening',
        'weight.period': 'Time of day',
        'weight.restart': 'The previous backend is still running. Existing records appear under Evening. Quit and reopen DeepSeek Harness to edit weights.',
        'weight.edit': 'Edit',
        'weight.update': 'Update record',
        'weight.conflict': 'This measurement changed in another window. Load the latest record before editing again.',
        'weight.loadLatest': 'Load latest record',
        'weight.deleted': 'Deleted weight for {date}.',
        'weight.saving': 'Saving…',
        'weight.saved': 'Saved weight for {date}.',
        'weight.empty': 'Enter a weight first',
        'weight.invalid': 'Enter a valid weight in kg',
        'weight.decimals': 'Use at most one decimal place',
        'weight.saveError': 'Could not save. Your input is kept; try again.',
        'weight.history': 'Show morning and evening history',
        'weight.historyHide': 'Hide history',
        'weight.historyEmpty': 'No history yet',
        'weight.delete': 'Delete',
        'weight.deleteConfirm': 'Delete {value} kg for {date}?',
        'weight.deleteYes': 'Delete',
        'weight.deleteError': 'Could not delete. Try again.',
        'chart.caption': 'Morning and evening are plotted separately. Hover or focus a point to compare that day’s measurements.',
        'chart.aria': 'Weight trend chart',
        'chart.point': '{date}, {value} kg',
        'chart.empty': 'No weight records yet. Add a weight below.',
        'data.recovered': 'Recovered a data file from its backup.',
        'data.dropped': 'Ignored {n} invalid record(s).',
        'data.duplicate': 'Merged {n} duplicate record(s).',
        'data.migrated': 'Migrated legacy check-in data.',
        'data.corrupt': 'A data file is damaged; the original was kept: {file}',
        'data.unsupported': 'The data format is newer than this plugin. Update dsh-diet first.',
        'data.io': 'Could not read or write local data. Check file permissions.',
        'state.loading': 'Reading data…',
        'state.error': 'Could not read the data right now.',
        'state.retry': 'Retry',
        'footer.local': 'Stored locally · No network',
      },
    }

    /* ----------------------------------------------------------- style */

    const STYLE = `
.diet-page{--diet-page:#F5FAF6;--diet-card:#FFFFFF;--diet-text:#294437;--diet-text-2:#526E5E;--diet-accent:#51A073;--diet-action:#2F7B54;--diet-on-action:#FFFFFF;--diet-tint:#E5F3E9;--diet-border:#D7E8DC;--diet-control-border:#69977E;--diet-focus:#36865D;box-sizing:border-box;flex:1;min-height:0;height:100%;width:100%;padding:calc(clamp(20px,3vw,40px) + var(--dsh-frame-top-clearance,0px)) clamp(20px,3vw,40px) clamp(20px,3vw,40px);overflow-y:auto;overflow-x:hidden;container-type:inline-size;background:var(--diet-page);color:var(--diet-text);font-variant-numeric:tabular-nums}
.diet-page[data-scheme="dark"]{--diet-page:#142019;--diet-card:#1D2B23;--diet-text:#E2F0E7;--diet-text-2:#A6BFAF;--diet-accent:#78C99A;--diet-action:#78C99A;--diet-on-action:#142019;--diet-tint:#293D30;--diet-border:#364D3E;--diet-control-border:#5E7C68;--diet-focus:#78C99A}
.diet-shell{max-width:1080px;margin:0 auto;display:flex;flex-direction:column;gap:18px}
.diet-header{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
.diet-brand{display:flex;align-items:center;gap:14px;min-width:0}
.diet-brand-icon{flex:none;display:block;width:54px;height:54px;border-radius:15px}
.diet-brand-text{display:flex;flex-direction:column;gap:1px;min-width:0}
.diet-brand-title{margin:0;font-size:22px;line-height:28px;font-weight:600;letter-spacing:-.01em}
.diet-brand-slogan{margin:0;font-size:12.5px;line-height:19px;color:var(--diet-text-2)}
.diet-brand-desc{margin:0;font-size:11.5px;line-height:17px;color:var(--diet-text-2)}
.diet-stats{display:flex;gap:10px;flex-wrap:wrap}
.diet-stat{min-width:112px;box-sizing:border-box;padding:9px 14px;border:1px solid var(--diet-border);border-radius:12px;background:var(--diet-card)}
.diet-stat-label{font-size:11.5px;line-height:16px;color:var(--diet-text-2)}
.diet-stat-value{font-size:20px;line-height:26px;font-weight:600}
.diet-stat-value small{margin-left:3px;font-size:11.5px;font-weight:500;color:var(--diet-text-2)}
.diet-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px;align-items:start}
.diet-col{display:flex;flex-direction:column;gap:18px;min-width:0}
.diet-card{box-sizing:border-box;padding:17px 17px 15px;border:1px solid var(--diet-border);border-radius:12px;background:var(--diet-card);min-width:0}
.diet-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.diet-card-title{margin:0;font-size:14.5px;line-height:21px;font-weight:600}
.diet-goal{display:grid;gap:12px;background:linear-gradient(115deg,var(--diet-card) 25%,var(--diet-tint))}
.diet-goal-row{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap}
.diet-goal-title{display:flex;align-items:center;gap:8px;color:var(--diet-action)}
.diet-goal-metrics{display:grid;grid-template-columns:1fr 1.35fr 1fr;gap:6px;align-items:end}
.diet-goal-metrics>div:nth-child(2){text-align:center}
.diet-goal-metrics>div:last-child{text-align:right}
.diet-goal-metrics strong{display:block;font-size:18px;line-height:26px;color:var(--diet-text);font-weight:550}
.diet-goal-metrics small{font-size:12px;font-weight:400}
.diet-goal-metrics>div:nth-child(2) strong{font-size:24px;color:var(--diet-action)}
.diet-goal-track{height:7px;background:var(--diet-border);border-radius:9px;margin:2px 6px}
.diet-goal-fill{position:relative;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--diet-accent),var(--diet-action));transition:width .5s ease}
.diet-goal-fill::after{content:'';position:absolute;right:0;top:50%;transform:translate(50%,-50%);width:10px;height:10px;border:2px solid var(--diet-card);box-shadow:0 0 0 1px var(--diet-accent);border-radius:50%;background:var(--diet-action)}
.diet-goal-complete{color:var(--diet-action);font-weight:600;animation:diet-arrive .45s ease-out}
@keyframes diet-arrive{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){.diet-goal-fill{transition:none}.diet-goal-complete{animation:none}}
.diet-goal-form{display:grid;gap:12px}
.diet-goal-form .diet-seg{border:1px solid var(--diet-border)}
.diet-goal-form .diet-field{gap:10px 16px}
.diet-goal-form .diet-label{gap:6px}
.diet-goal-line{stroke:var(--diet-action);stroke-width:1.5;stroke-dasharray:3 4}
.diet-weight-legend .diet-goal-toggle{--series:var(--diet-action);border:0;background:none;font:inherit;color:var(--diet-action);cursor:pointer;padding:0}
.diet-key.diet-goal-toggle::before{border-top-style:dotted}
.diet-goal-toggle[aria-pressed="false"]{text-decoration:line-through;color:var(--diet-text-2);--series:var(--diet-text-2)}
@container(max-width:420px){.diet-goal{padding:13px}.diet-goal-metrics strong{font-size:15px}.diet-goal-metrics>div:nth-child(2) strong{font-size:19px}.diet-goal-metrics small{font-size:10px}}
.diet-sub{margin:0;font-size:12px;line-height:18px;color:var(--diet-text-2)}
.diet-cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.diet-cal-title{margin:0;font-size:14.5px;line-height:21px;font-weight:600}
.diet-nav{display:flex;align-items:center;gap:1px}
.diet-iconbtn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--diet-text-2);cursor:pointer}
.diet-iconbtn:hover{background:var(--diet-tint);color:var(--diet-text)}
.diet-linkbtn{padding:3px 6px;border:none;border-radius:6px;background:none;font:inherit;font-size:12px;line-height:18px;color:var(--diet-action);cursor:pointer}
.diet-linkbtn:hover{background:var(--diet-tint)}
.diet-weekdays,.diet-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.diet-weekdays{margin-bottom:4px}
.diet-weekday{text-align:center;font-size:11px;line-height:16px;font-weight:500;color:var(--diet-text-2)}
.diet-week + .diet-week{margin-top:4px}
.diet-day{position:relative;display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:34px;aspect-ratio:1/1;border:1px solid transparent;border-radius:8px;font-size:13px;line-height:18px;color:var(--diet-text)}
.diet-day[data-empty="true"]{visibility:hidden}
.diet-day[data-future="true"]{color:var(--diet-text-2);border-style:dashed;border-color:var(--diet-border)}
.diet-day[data-today="true"]{border-color:var(--diet-focus)}
.diet-day[data-checked="true"]{background:var(--diet-action);color:var(--diet-on-action);font-weight:600}
.diet-day[data-checked="true"][data-today="true"]{box-shadow:0 0 0 2px var(--diet-card),0 0 0 3px var(--diet-focus)}
.diet-day-check{position:absolute;top:3px;right:3px;width:10px;height:10px;color:var(--diet-on-action)}
.diet-legend{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-top:13px;font-size:11.5px;line-height:16px;color:var(--diet-text-2)}
.diet-legend-item{display:inline-flex;align-items:center;gap:5px}
.diet-swatch{box-sizing:border-box;width:12px;height:12px;border:1px solid var(--diet-border);border-radius:4px;background:var(--diet-card)}
.diet-swatch[data-checked="true"]{border-color:var(--diet-action);background:var(--diet-action)}
.diet-swatch[data-today="true"]{border-color:var(--diet-focus)}
.diet-swatch[data-future="true"]{opacity:.55}
.diet-checkin{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:14px;padding-top:14px;border-top:1px solid var(--diet-border)}
.diet-backfill{display:flex;align-items:flex-end;flex-wrap:wrap;gap:8px;margin-top:13px;padding-top:12px;border-top:1px solid var(--diet-border)}
.diet-date-field{display:inline-flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12.5px;line-height:18px;color:var(--diet-text-2)}
.diet-date-input{box-sizing:border-box;width:156px;max-width:100%;height:33px;padding:0 8px;border:1px solid var(--diet-control-border);border-radius:8px;background:var(--diet-card);color:var(--diet-text);color-scheme:light;font:inherit;font-size:12.5px}
.diet-page[data-scheme="dark"] .diet-date-input{color-scheme:dark}
.diet-backfill-status{flex-basis:100%;margin:0}
.diet-conflict{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.diet-done{display:inline-flex;align-items:center;gap:6px;padding:0;border:0;background:none;font:inherit;font-size:13px;line-height:20px;font-weight:500;color:var(--diet-action);cursor:default}
.diet-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.diet-hint{margin:0;font-size:11.5px;line-height:17px;color:var(--diet-text-2)}
.diet-error{font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary,#B3261E)}
.diet-ok{font-size:12px;line-height:18px;color:var(--diet-action)}
.diet-primary{height:34px;padding:0 15px;border:1px solid transparent;border-radius:9px;background:var(--diet-action);color:var(--diet-on-action);font:inherit;font-size:13px;line-height:20px;font-weight:600;cursor:pointer}
.diet-primary:hover:not(:disabled){filter:brightness(1.05)}
.diet-primary:disabled{opacity:.55;cursor:default}
.diet-btn{height:32px;padding:0 12px;border:1px solid var(--diet-control-border);border-radius:8px;background:var(--diet-card);color:var(--diet-text);font:inherit;font-size:12.5px;line-height:18px;cursor:pointer}
.diet-btn:hover:not(:disabled){background:var(--diet-tint)}
.diet-btn:disabled,.diet-btn[aria-disabled="true"]{opacity:.55;cursor:default}
.diet-confirm{display:inline-flex;align-items:center;flex-wrap:wrap;gap:7px;font-size:12px;line-height:18px;color:var(--diet-text-2)}
.diet-seg{display:inline-flex;flex-wrap:wrap;max-width:100%;gap:2px;padding:2px;border-radius:9px;background:var(--diet-tint)}
.diet-seg button{padding:4px 8px;border:none;border-radius:7px;background:transparent;font:inherit;font-size:11.5px;line-height:17px;color:var(--diet-text-2);cursor:pointer;white-space:nowrap}
.diet-seg button[data-active="true"]{background:var(--diet-card);color:var(--diet-text);font-weight:600;box-shadow:inset 0 0 0 1px var(--diet-control-border)}
.diet-latest{display:flex;align-items:baseline;gap:6px;margin:2px 0 0;font-size:12px;line-height:18px;color:var(--diet-text-2)}
.diet-latest strong{font-size:16px;line-height:22px;font-weight:600;color:var(--diet-text)}
.diet-chart{margin-top:8px;position:relative;width:100%}
.diet-chart svg{display:block;width:100%;overflow:visible}
.diet-chart .diet-axis-text{fill:var(--diet-text-2);font-size:10px}
.diet-chart .diet-grid-line{stroke:var(--diet-border);stroke-width:1;shape-rendering:crispEdges}
.diet-page{--diet-morning:#B87716;--diet-evening:#286B82}
.diet-page[data-scheme="dark"]{--diet-morning:#F2BE63;--diet-evening:#75C5DA}
.diet-card [data-period="morning"]{--series:var(--diet-morning)}
.diet-card [data-period="evening"]{--series:var(--diet-evening)}
.diet-weight-legend{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px;font-size:12px}
.diet-key{display:inline-flex;align-items:center;gap:6px}
.diet-key::before{content:'';width:24px;border-top:2px solid var(--series)}
.diet-key[data-period="evening"]::before{border-top-style:dashed}
.diet-tooltip-values{display:grid;grid-template-columns:max-content max-content;column-gap:5px;text-align:left}
.diet-chart .diet-line{fill:none;stroke:var(--series);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.diet-line[data-period="evening"]{stroke-dasharray:6 5}
.diet-point{fill:var(--diet-card);stroke:var(--series);stroke-width:2;cursor:pointer;transition:r .12s ease}
.diet-point[data-active="true"]{fill:var(--series)}
.diet-point:focus-visible{outline:none;stroke-width:3}
.diet-tooltip{position:absolute;z-index:2;transform:translate(-50%,-100%);padding:4px 8px;border:1px solid var(--diet-control-border);border-radius:7px;background:var(--diet-card);color:var(--diet-text);font-size:11px;line-height:16px;white-space:nowrap;pointer-events:none}
.diet-chart-empty{display:flex;align-items:center;justify-content:center;box-sizing:border-box;height:180px;margin-top:8px;border:1px dashed var(--diet-border);border-radius:10px;font-size:12px;color:var(--diet-text-2)}
.diet-caption{margin:8px 0 0;font-size:11px;line-height:16px;color:var(--diet-text-2)}
.diet-editor{display:flex;flex-direction:column;gap:8px;margin-top:13px;padding-top:13px;border-top:1px solid var(--diet-border)}
.diet-field{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.diet-label{display:inline-flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12.5px;line-height:18px;color:var(--diet-text-2)}
.diet-input{box-sizing:border-box;width:104px;height:33px;padding:0 10px;border:1px solid var(--diet-control-border);border-radius:8px;background:var(--diet-card);color:var(--diet-text);font:inherit;font-size:14px;line-height:20px}
.diet-input::placeholder{color:var(--diet-text-2);opacity:1}
.diet-unit{font-size:12px;color:var(--diet-text-2)}
.diet-history{margin-top:12px;padding-top:10px;border-top:1px solid var(--diet-border)}
.diet-history-list{list-style:none;max-height:216px;margin:6px 0 0;padding:0;overflow-y:auto;overscroll-behavior:contain}
.diet-history-row{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr);align-items:center;gap:10px;padding:7px 0;border-bottom:1px dashed var(--diet-border);font-size:12.5px;line-height:18px}
.diet-history-row:last-child{border-bottom:none}
.diet-history-date{color:var(--diet-text-2)}
.diet-history-weight{font-weight:600}
.diet-history-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-start;min-width:0}
.diet-history-row > .diet-confirm{grid-column:1/-1}
.diet-banner{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 14px;border:1px solid var(--dsw-alias-state-error-primary,#B3261E);border-radius:12px;background:var(--diet-card);font-size:12.5px;line-height:19px}
.diet-banner-text{min-width:0;overflow-wrap:anywhere;color:var(--diet-text)}
.diet-notice{padding:10px 13px;border:1px solid var(--diet-border);border-radius:11px;background:var(--diet-tint);font-size:12px;line-height:18px;color:var(--diet-text)}
.diet-footer{display:flex;align-items:center;justify-content:center;gap:7px;padding-top:2px;font-size:11px;line-height:16px;color:var(--diet-text-2)}
.diet-dot{width:5px;height:5px;border-radius:50%;background:var(--diet-accent)}
.diet-noscript{font-size:13px;color:var(--diet-text-2)}
.diet-page button:focus-visible,.diet-page input:focus-visible,.diet-page [tabindex]:focus-visible{outline:2px solid var(--diet-focus);outline-offset:2px}
@container (max-width:760px){.diet-grid{grid-template-columns:minmax(0,1fr)}}
@container (max-width:380px){.diet-day{min-height:0;font-size:11px}.diet-weekdays,.diet-week{gap:2px}.diet-history-row{grid-template-columns:repeat(2,minmax(0,1fr))}.diet-history-actions{grid-column:1/-1}}
@media (max-width:860px){.diet-brand-title{font-size:20px}.diet-page{padding:calc(20px + var(--dsh-frame-top-clearance,0px)) 20px 20px}}
@media (prefers-reduced-motion:reduce){.diet-page *{transition:none!important;animation:none!important}}
`

    /* --------------------------------------------------------- helpers */

    const pad2 = (value) => String(value).padStart(2, '0')

    /** @param {string} key */
    function dateParts(key) {
      const [year, month, day] = key.split('-').map(Number)
      return { year, month, day }
    }

    /** @param {string} key */
    function dateOfKey(key) {
      const { year, month, day } = dateParts(key)
      const date = new Date(0)
      date.setFullYear(year, month - 1, day)
      date.setHours(0, 0, 0, 0)
      return date
    }

    /** @param {Date} [date] */
    function keyOfDate(date = new Date()) {
      return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    }

    /** @param {string} key @param {number} days */
    function addDays(key, days) {
      const { year, month, day } = dateParts(key)
      const date = new Date(0)
      date.setFullYear(year, month - 1, day + days)
      date.setHours(0, 0, 0, 0)
      return keyOfDate(date)
    }

    /** @param {number} value */
    function niceStep(value) {
      const exponent = Math.floor(Math.log10(value))
      const magnitude = 10 ** exponent
      const fraction = value / magnitude
      const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
      return nice * magnitude
    }

    /** @param {string} key */
    function dayNumber(key) {
      const { year, month, day } = dateParts(key)
      return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000)
    }

    /** @param {number} value */
    function keyOfDayNumber(value) {
      const date = new Date(value * 86_400_000)
      return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
    }

    /** @param {number} year @param {number} month 1-based @param {number} day */
    function dayKey(year, month, day) {
      return `${year}-${pad2(month)}-${pad2(day)}`
    }

    /** @param {number} year @param {number} month 1-based */
    function daysInMonth(year, month) {
      const date = new Date(0)
      date.setFullYear(year, month, 0)
      date.setHours(0, 0, 0, 0)
      return date.getDate()
    }

    /** @param {string} key @param {string} locale */
    function formatLongDate(key, locale) {
      try {
        return new Intl.DateTimeFormat(locale, {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).format(dateOfKey(key))
      } catch {
        return key
      }
    }

    /** @param {string} key @param {string} locale */
    function formatMonthTitle(year, month, locale) {
      try {
        return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(
          dateOfKey(dayKey(year, month, 1)),
        )
      } catch {
        return `${year}-${pad2(month)}`
      }
    }

    /** @param {string} key @param {number} span */
    function formatAxisDate(key, span) {
      const { year, month, day } = dateParts(key)
      return span > 330 ? `${year}/${month}` : `${month}/${day}`
    }

    /** @param {number} value */
    function formatWeight(value) {
      return Number(value).toFixed(1)
    }

    /**
     * Parse and validate one weight entry. A rejected value never reaches the
     * Host and never replaces a stored record.
     * @param {string} input
     * @returns {{ value?: number, error?: string }}
     */
    function parseWeightInput(input) {
      const text = String(input).trim()
      if (text === '') return { error: 'weight.empty' }
      if (!/^\d+(?:\.\d+)?$/.test(text)) return { error: 'weight.invalid' }
      const value = Number(text)
      if (!Number.isFinite(value) || value <= 0) return { error: 'weight.invalid' }
      if (!/^\d+(?:\.\d)?$/.test(text)) return { error: 'weight.decimals' }
      return { value: Math.round(value * 10) / 10 }
    }

    /** @param {string} key */
    function monthOfKey(key) {
      const { year, month } = dateParts(key)
      return { year, month }
    }

    /** @typedef {{ code?: string, path?: string, message?: string }} DietError */

    /** @param {unknown} data */
    function requestError(data) {
      const error = new Error('diet request failed')
      const shape = typeof data === 'object' && data !== null ? data : {}
      error.code = typeof shape.code === 'string' ? shape.code : 'io'
      error.path = typeof shape.path === 'string' ? shape.path : undefined
      error.message = typeof shape.message === 'string' ? shape.message : 'diet request failed'
      return error
    }

    /* ----------------------------------------------------------- icons */

    const CheckGlyph = ({ size = 12, className }) =>
      h(
        'svg',
        {
          viewBox: '0 0 16 16',
          width: size,
          height: size,
          fill: 'none',
          className,
          'aria-hidden': 'true',
        },
        h('path', {
          d: 'M3.4 8.4l3 3 6.2-7',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )

    const Chevron = ({ direction }) =>
      h(
        'svg',
        { viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', 'aria-hidden': 'true' },
        h('path', {
          d: direction === 'left' ? 'M9.8 3.4L5.2 8l4.6 4.6' : 'M6.2 3.4L10.8 8l-4.6 4.6',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )

    /** The supplied brand artwork, recolored for the active theme. */
    const BrandIcon = ({ scheme }) => {
      const dark = scheme === 'dark'
      const plate = dark ? '#293D30' : '#E0F0E4'
      const stroke = dark ? '#78C99A' : '#36865D'
      const leaf = dark ? '#78C99A' : '#56A879'
      return h(
        'svg',
        {
          className: 'diet-brand-icon',
          viewBox: '0 0 112 112',
          width: 54,
          height: 54,
          role: 'img',
          'aria-label': 'DSH Diet',
        },
        h('rect', { width: 112, height: 112, rx: 24, fill: plate }),
        h(
          'g',
          { transform: 'translate(16 16)' },
          h('rect', {
            x: 14,
            y: 23,
            width: 52,
            height: 45,
            rx: 12,
            fill: 'none',
            stroke,
            strokeWidth: 3,
          }),
          h('path', {
            d: 'M29 40 A12 12 0 0 1 51 40',
            fill: 'none',
            stroke,
            strokeWidth: 3,
            strokeLinecap: 'round',
          }),
          h('path', { d: 'M40 40 L46 33', stroke, strokeWidth: 3, strokeLinecap: 'round' }),
          h('path', {
            d: 'M40 23 C26 21 25 11 24 8 C37 8 43 13 40 23 M40 23 C41 12 48 8 58 9 C56 19 49 23 40 23',
            fill: leaf,
          }),
        ),
      )
    }

    /** A shell-style monoline glyph for the sidebar rail. */
    const DietGlyph = ({ size = 20 }) =>
      h(
        'svg',
        { viewBox: '0 0 20 20', width: size, height: size, fill: 'none', 'aria-hidden': 'true' },
        h('rect', {
          x: 3.2,
          y: 8.8,
          width: 13.6,
          height: 9,
          rx: 3,
          stroke: 'currentColor',
          strokeWidth: 1.4,
        }),
        h('path', {
          d: 'M6.9 14.3a3.7 3.7 0 0 1 6.2 0',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M10 14.3l1.4-1.9',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M10 8.4C6.8 8 6.5 5.2 6.3 4.7c3-.1 4.6 1.4 3.7 3.7',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M10 8.4c.3-2.9 2-4.1 4.6-3.8-.4 2.2-1.9 3.6-4.6 3.8',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
      )

    /* ------------------------------------------------------ chart layout */

    const WEIGHT_PERIODS = ['morning', 'evening']

    /**
     * Pure layout for one trend view. Dates map by their real day distance,
     * so a weekend gap looks like a weekend gap. Missing days are simply not
     * points; no zero or false measurement is inserted.
     */
    function buildChartLayout(points, range, today, width, targetKg = null) {
      const height = 218
      const margin = { left: 44, right: 14, top: 28, bottom: 26 }
      const totalWidth = Math.max(260, width)
      const plotWidth = totalWidth - margin.left - margin.right
      const plotHeight = height - margin.top - margin.bottom
      const totalDays = range === 'all' ? 0 : Number(range)

      const startKey = totalDays
        ? addDays(today, -(totalDays - 1))
        : points.length > 0
          ? points[0].date
          : today
      const endKey = totalDays ? today : points.length > 0 ? points[points.length - 1].date : today

      const filtered = points.filter((point) =>
        totalDays ? point.date >= startKey && point.date <= endKey : point.date <= today,
      )

      if (filtered.length === 0) return { width: totalWidth, height, empty: true, points: [] }

      const startDay = dayNumber(startKey)
      const endDay = dayNumber(endKey)
      const span = Math.max(0, endDay - startDay)

      let low = targetKg ?? Infinity
      let high = targetKg ?? -Infinity
      for (const point of filtered) {
        if (point.weightKg < low) low = point.weightKg
        if (point.weightKg > high) high = point.weightKg
      }
      let padding = Math.max(0.2, (high - low) * 0.18)
      if (high - low < 0.2) padding = 0.6
      low -= padding
      high += padding

      const step = Math.max(0.1, niceStep((high - low) / 4))
      let firstTick = Math.floor(low / step) * step
      let lastTick = Math.ceil(high / step) * step
      if (lastTick - firstTick < step * 2) lastTick = firstTick + step * 2

      const yTicks = []
      for (let value = firstTick; value <= lastTick + step / 1000; value += step) {
        const rounded = Number(value.toFixed(2))
        const y = margin.top + ((lastTick - rounded) / (lastTick - firstTick)) * plotHeight
        yTicks.push({ value: rounded, y })
      }

      const xTicks = []
      const tickCount = totalWidth < 420 ? 3 : 5
      const seen = new Set()
      for (let index = 0; index < tickCount; index += 1) {
        const offset = span === 0 ? 0 : Math.round((span * index) / (tickCount - 1))
        const key = keyOfDayNumber(startDay + offset)
        if (seen.has(key)) continue
        seen.add(key)
        const x = span === 0 ? margin.left + plotWidth / 2 : margin.left + ((startDay + offset - startDay) / span) * plotWidth
        xTicks.push({ key, x, label: formatAxisDate(key, span) })
      }

      const weightY = kg => margin.top + ((lastTick - kg) / (lastTick - firstTick)) * plotHeight
      const plotted = filtered.map((point) => {
        const day = dayNumber(point.date)
        const x = span === 0 ? margin.left + plotWidth / 2 : margin.left + ((day - startDay) / span) * plotWidth
        const y = weightY(point.weightKg)
        return { ...point, x, y }
      })

      return {
        width: totalWidth,
        height,
        empty: false,
        left: margin.left,
        right: margin.left + plotWidth,
        top: margin.top,
        bottom: margin.top + plotHeight,
        points: plotted,
        targetY: targetKg === null ? null : weightY(targetKg),
        series: WEIGHT_PERIODS.map(period => ({ period, entries: plotted.filter(entry => entry.period === period) })),
        yTicks,
        xTicks,
      }
    }

    /* --------------------------------------------------------- sections */

    function createComponents(ctx, text, localeId) {
      const useLocaleVersion = () => {
        const [, setVersion] = useState(0)
        useEffect(() => {
          const off = ctx.locale.subscribe(() => setVersion((value) => value + 1))
          return () => {
            if (typeof off === 'function') off()
          }
        }, [])
      }

      const readScheme = () => {
        try {
          return ctx.theme?.getTheme?.()?.active?.colorScheme === 'dark' ? 'dark' : 'light'
        } catch {
          return 'light'
        }
      }

      const useScheme = () =>
        useSyncExternalStore(
          useCallback((notify) => {
            const off = ctx.on?.('theme/change', notify)
            return typeof off === 'function' ? off : () => {}
          }, []),
          readScheme,
          readScheme,
        )

      const ActionError = (error, kind) => {
        const code = error?.code
        if (code === 'invalid-weight') return text('weight.invalid')
        if (code === 'conflict') return text('weight.conflict')
        if (code === 'invalid-date' || code === 'future-date') {
          return text(kind === 'checkin' ? 'checkin.backfillInvalid' : 'weight.dateInvalid')
        }
        if (code === 'corrupt') return text('data.corrupt', { file: error?.path ?? '' })
        if (code === 'unsupported') return text('data.unsupported')
        if (code === 'io') return text('data.io')
        return kind === 'checkin'
          ? text('checkin.error')
          : kind === 'delete'
            ? text('weight.deleteError')
            : text('weight.saveError')
      }

      const WarningText = (warning) => {
        switch (warning?.code) {
          case 'invalid-goal':
            return text('goal.warning')
          case 'recovered':
            return text('data.recovered')
          case 'dropped-checkins':
          case 'dropped-weights':
            return text('data.dropped', { n: warning.count ?? 0 })
          case 'duplicate-weights':
            return text('data.duplicate', { n: warning.count ?? 0 })
          case 'legacy-migrated':
            return text('data.migrated')
          default:
            return null
        }
      }

      function CalendarCard({ state, view, setView, send }) {
        const [busy, setBusy] = useState(false)
        const [error, setError] = useState(null)
        const [undoArmed, setUndoArmed] = useState(false)
        const [backfillDate, setBackfillDate] = useState('')
        const [backfillMessage, setBackfillMessage] = useState(null)
        const checkinButtonRef = useRef(null)
        const undoButtonRef = useRef(null)
        const undoConfirmRef = useRef(null)

        useEffect(() => {
          if (undoArmed) undoConfirmRef.current?.focus()
        }, [undoArmed])

        const today = state.today
        const checked = new Set(state.checkins)
        const todayChecked = checked.has(today)
        const current = monthOfKey(today)
        const isCurrentMonth = view.year === current.year && view.month === current.month

        const shiftMonth = (delta) => {
          const date = dateOfKey(dayKey(view.year, view.month, 1))
          date.setMonth(date.getMonth() + delta)
          setView({ year: date.getFullYear(), month: date.getMonth() + 1 })
          setUndoArmed(false)
        }

        const backToThisMonth = () => {
          setView({ year: current.year, month: current.month })
          setUndoArmed(false)
        }

        const run = async (action, payload) => {
          if (busy) return
          if (
            action === 'backfillCheckin' &&
            (!/^\d{4}-\d{2}-\d{2}$/.test(backfillDate) || backfillDate >= today)
          ) {
            setBackfillMessage({ kind: 'error', text: text('checkin.backfillInvalid') })
            return
          }
          setBusy(true)
          if (action === 'backfillCheckin') setBackfillMessage(null)
          else setError(null)
          try {
            const result = await send(action, payload)
            if (action === 'backfillCheckin') {
              setBackfillMessage({
                kind: 'ok',
                text: result.changed
                  ? text('checkin.backfillSaved', { date: formatLongDate(backfillDate, localeId()) })
                  : text('checkin.backfillExists'),
              })
            } else {
              setUndoArmed(false)
              if (action === 'undoCheckin') requestAnimationFrame(() => checkinButtonRef.current?.focus())
            }
          } catch (error) {
            const message = ActionError(error, 'checkin')
            if (action === 'backfillCheckin') setBackfillMessage({ kind: 'error', text: message })
            else setError(message)
          } finally {
            setBusy(false)
          }
        }

        const monthTitle = formatMonthTitle(view.year, view.month, localeId())

        const firstOffset = (dateOfKey(dayKey(view.year, view.month, 1)).getDay() + 6) % 7
        const totalDays = daysInMonth(view.year, view.month)
        const cells = []
        for (let index = 0; index < firstOffset; index += 1) cells.push(null)
        for (let day = 1; day <= totalDays; day += 1) cells.push(day)
        while (cells.length % 7 !== 0) cells.push(null)
        const weeks = []
        for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7))

        const weekdayKeys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

        const cellLabel = (key) => {
          const date = formatLongDate(key, localeId())
          if (checked.has(key) && key === today) return text('calendar.day.todayChecked', { date })
          if (checked.has(key)) return text('calendar.day.checked', { date })
          if (key === today) return text('calendar.day.today', { date })
          if (key > today) return text('calendar.day.future', { date })
          return text('calendar.day.normal', { date })
        }

        return h(
          'section',
          { className: 'diet-card', 'aria-label': text('calendar.title') },
          h(
            'div',
            { className: 'diet-cal-head' },
            h('h2', { className: 'diet-cal-title' }, monthTitle),
            h(
              'div',
              { className: 'diet-nav' },
              isCurrentMonth
                ? null
                : h(
                    'button',
                    {
                      type: 'button',
                      className: 'diet-linkbtn',
                      onClick: backToThisMonth,
                    },
                    text('calendar.back'),
                  ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'diet-iconbtn',
                  'aria-label': text('calendar.prev'),
                  onClick: () => shiftMonth(-1),
                },
                h(Chevron, { direction: 'left' }),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'diet-iconbtn',
                  'aria-label': text('calendar.next'),
                  onClick: () => shiftMonth(1),
                },
                h(Chevron, { direction: 'right' }),
              ),
            ),
          ),
          h(
            'div',
            { role: 'grid', 'aria-label': monthTitle },
            h(
              'div',
              { className: 'diet-weekdays', role: 'row' },
              weekdayKeys.map((name) =>
                h(
                  'div',
                  { key: name, className: 'diet-weekday', role: 'columnheader' },
                  text(`weekday.${name}`),
                ),
              ),
            ),
            weeks.map((week, weekIndex) =>
              h(
                'div',
                { key: `week-${weekIndex}`, className: 'diet-week', role: 'row' },
                week.map((day, dayIndex) => {
                  if (day === null) {
                    return h('span', {
                      key: `empty-${weekIndex}-${dayIndex}`,
                      className: 'diet-day',
                      'data-empty': 'true',
                      'aria-hidden': 'true',
                    })
                  }
                  const key = dayKey(view.year, view.month, day)
                  const isToday = key === today
                  const isChecked = checked.has(key)
                  const isFuture = key > today
                  return h(
                    'div',
                    {
                      key,
                      className: 'diet-day',
                      role: 'gridcell',
                      'aria-label': cellLabel(key),
                      'data-today': isToday ? 'true' : undefined,
                      'data-checked': isChecked ? 'true' : undefined,
                      'data-future': isFuture ? 'true' : undefined,
                    },
                    String(day),
                    isChecked ? h(CheckGlyph, { size: 10, className: 'diet-day-check' }) : null,
                  )
                }),
              ),
            ),
          ),
          h(
            'div',
            { className: 'diet-legend' },
            h(
              'span',
              { className: 'diet-legend-item' },
              h('span', { className: 'diet-swatch', 'data-checked': 'true' }),
              text('calendar.legend.checked'),
            ),
            h(
              'span',
              { className: 'diet-legend-item' },
              h('span', { className: 'diet-swatch', 'data-today': 'true' }),
              text('calendar.legend.today'),
            ),
            h(
              'span',
              { className: 'diet-legend-item' },
              h('span', { className: 'diet-swatch', 'data-future': 'true' }),
              text('calendar.legend.future'),
            ),
          ),
          h(
            'div',
            { className: 'diet-checkin' },
            h(
              'button',
              {
                type: 'button',
                ref: checkinButtonRef,
                className: todayChecked ? 'diet-done' : 'diet-primary',
                'aria-disabled': todayChecked || busy ? 'true' : undefined,
                onClick: () => {
                  if (!todayChecked && !busy) void run('checkin')
                },
              },
              todayChecked ? h(CheckGlyph, { size: 14 }) : null,
              todayChecked ? text('checkin.done') : busy ? text('checkin.busy') : text('checkin.button'),
            ),
            todayChecked ? h('span', { className: 'diet-sr-only', role: 'status' }, text('checkin.done')) : null,
            todayChecked
              ? h(
                  'button',
                  {
                    type: 'button',
                    ref: undoButtonRef,
                    className: 'diet-btn',
                    'aria-expanded': undoArmed ? 'true' : 'false',
                    'aria-disabled': busy ? 'true' : undefined,
                    onClick: () => {
                      if (!busy) setUndoArmed(true)
                    },
                  },
                  text('checkin.undo'),
                )
              : null,
            todayChecked && undoArmed
              ? h(
                  'span',
                  { className: 'diet-confirm' },
                  text('checkin.confirm'),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'diet-btn',
                      ref: undoConfirmRef,
                      'aria-disabled': busy ? 'true' : undefined,
                      onClick: () => {
                        if (!busy) void run('undoCheckin')
                      },
                    },
                    text('checkin.confirmYes'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'diet-btn',
                      'aria-disabled': busy ? 'true' : undefined,
                      onClick: () => {
                        if (busy) return
                        setUndoArmed(false)
                        undoButtonRef.current?.focus()
                      },
                    },
                    text('checkin.cancel'),
                  ),
                )
              : null,
            busy && todayChecked ? h('span', { className: 'diet-sub' }, text('checkin.busy')) : null,
            error === null ? null : h('span', { className: 'diet-error', role: 'alert' }, error),
          ),
          h('p', { className: 'diet-hint', style: { marginTop: '9px' } }, text('checkin.hint')),
          h(
            'form',
            {
              className: 'diet-backfill',
              onSubmit: (event) => {
                event.preventDefault()
                void run('backfillCheckin', { date: backfillDate })
              },
            },
            h(
              'label',
              { className: 'diet-date-field' },
              text('checkin.backfillDate'),
              h('input', {
                className: 'diet-date-input',
                type: 'date',
                max: addDays(today, -1),
                value: backfillDate,
                disabled: busy,
                onChange: (event) => {
                  setBackfillDate(event.target.value)
                  setBackfillMessage(null)
                },
              }),
            ),
            h(
              'button',
              { type: 'submit', className: 'diet-btn', disabled: busy },
              busy ? text('checkin.busy') : text('checkin.backfill'),
            ),
            backfillMessage === null
              ? null
              : h(
                  'p',
                  {
                    className: `diet-backfill-status ${backfillMessage.kind === 'error' ? 'diet-error' : 'diet-ok'}`,
                    role: backfillMessage.kind === 'error' ? 'alert' : 'status',
                  },
                  backfillMessage.text,
                ),
          ),
        )
      }

      function TrendChart({ points, range, today, emptyLabel, targetKg }) {
        const wrapRef = useRef(null)
        const [width, setWidth] = useState(0)
        const [active, setActive] = useState(null)

        useEffect(() => {
          const element = wrapRef.current
          if (element === null) return
          const update = () => setWidth(element.clientWidth)
          update()
          if (typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(update)
            observer.observe(element)
            return () => observer.disconnect()
          }
          window.addEventListener('resize', update)
          return () => window.removeEventListener('resize', update)
        }, [])

        const layout = useMemo(
          () => buildChartLayout(points, range, today, width > 0 ? width : 640, targetKg),
          [points, range, today, width, targetKg],
        )

        useEffect(() => {
          setActive(null)
        }, [range])

        if (layout.empty) {
          return h(
            'div',
            { className: 'diet-chart', ref: wrapRef },
            h('div', { className: 'diet-chart-empty' }, emptyLabel),
          )
        }

        const point = active === null ? undefined : layout.points.find(entry => slotKey(entry) === active)
        const tooltipLeft =
          point === undefined
            ? 0
            : Math.min(Math.max(point.x, 90), Math.max(90, layout.width - 90))

        return h(
          'div',
          { className: 'diet-chart', ref: wrapRef, onMouseLeave: () => setActive(null) },
          h(
            'svg',
            {
              width: layout.width,
              height: layout.height,
              viewBox: `0 0 ${layout.width} ${layout.height}`,
              role: 'group',
              'aria-label': text('chart.aria'),
            },
            h('text', { x: layout.left - 7, y: layout.top - 14, textAnchor: 'end', className: 'diet-axis-text' }, text('weight.unit')),
            layout.yTicks.map((tick) =>
              h(
                'g',
                { key: `y-${tick.value}` },
                h('line', {
                  x1: layout.left,
                  x2: layout.right,
                  y1: tick.y,
                  y2: tick.y,
                  className: 'diet-grid-line',
                }),
                h(
                  'text',
                  {
                    x: layout.left - 7,
                    y: tick.y + 3.5,
                    textAnchor: 'end',
                    className: 'diet-axis-text',
                  },
                  tick.value.toFixed(1),
                ),
              ),
            ),
            layout.xTicks.map((tick) =>
              h(
                'text',
                {
                  key: `x-${tick.key}`,
                  x: tick.x,
                  y: layout.height - 8,
                  textAnchor: 'middle',
                  className: 'diet-axis-text',
                },
                tick.label,
              ),
            ),
            layout.targetY === null ? null : h('line', {
              className: 'diet-goal-line', x1: layout.left, x2: layout.right,
              y1: layout.targetY, y2: layout.targetY, 'aria-hidden': true,
            }),
            layout.series.map(({ period, entries }) => entries.length > 1
              ? h('polyline', {
                  key: period,
                  'data-period': period,
                  className: 'diet-line',
                  points: entries.map((entry) => `${entry.x},${entry.y}`).join(' '),
                })
              : null),
            layout.points.map(entry =>
              h('circle', {
                key: slotKey(entry),
                'data-period': entry.period,
                cx: entry.x,
                cy: entry.y,
                r: point?.date === entry.date ? 5 : 4,
                className: 'diet-point',
                'data-active': point?.date === entry.date ? 'true' : undefined,
                tabIndex: 0,
                role: 'img',
                'aria-label': text('chart.point', {
                  date: slotLabel(entry),
                  value: formatWeight(entry.weightKg),
                }),
                onMouseEnter: () => setActive(slotKey(entry)),
                onFocus: () => setActive(slotKey(entry)),
                onBlur: () => setActive(null),
              }),
            ),
          ),
          tooltipLeft === 0
            ? null
            : h(
                'div',
                {
                  className: 'diet-tooltip',
                  style: {
                    left: `${tooltipLeft}px`,
                    top: `${point.y < 76 ? point.y + 10 : point.y - 10}px`,
                    transform: point.y < 76 ? 'translateX(-50%)' : undefined,
                  },
                  'aria-hidden': 'true',
                },
                h('div', null, formatLongDate(point.date, localeId())),
                h('div', { className: 'diet-tooltip-values' },
                  layout.points.filter(entry => entry.date === point.date).flatMap(entry => [
                    h('span', { key: entry.period, className: 'diet-key', 'data-period': entry.period }, text(`weight.${entry.period}`)),
                    h('span', { key: `${entry.period}-value` }, `· ${formatWeight(entry.weightKg)} kg`),
                  ])),
              ),
        )
      }

      // The page can reload before the Host. A date-only Host cannot safely
      // write two measurements, even if its current list happens to be empty.
      function normalizeDietState(data) {
        return { ...data, weights: data.weights.map(record => ({ period: 'evening', ...record })) }
      }

      const slotKey = ({ date, period }) => `${date}:${period}`
      const slotLabel = ({ date, period }) => `${formatLongDate(date, localeId())} ${text(`weight.${period}`)}`
      const weightBase = (record) =>
        record === undefined ? null : { updatedAt: record.updatedAt, weightKg: record.weightKg }
      const matchesWeightBase = (base, record) =>
        (base?.updatedAt ?? null) === (record?.updatedAt ?? null) &&
        (base?.weightKg ?? null) === (record?.weightKg ?? null)

      const basisName = basis => text(basis === 'latest' ? 'goal.latest' : `weight.${basis}`)

      function GoalEditor({ initial, weights, send, close }) {
        const [basis, setBasis] = useState(initial.basis)
        const first = weights.find(record => basis === 'latest' || record.period === basis)
        // A null draft follows the earliest measurement until manually changed.
        const [start, setStart] = useState(initial.start)
        const startValue = start ?? (first ? formatWeight(first.weightKg) : '')
        const [target, setTarget] = useState(initial.target)
        const [confirm, setConfirm] = useState(false)
        const [busy, setBusy] = useState(false)
        const [error, setError] = useState(null)

        const save = async (remove) => {
          if (busy) return
          const startKg = parseWeightInput(startValue).value
          const targetKg = parseWeightInput(target).value
          if (!remove && (!startKg || !targetKg || startKg === targetKg)) {
            setError('goal.invalid')
            return
          }
          setBusy(true)
          setError(null)
          try {
            await send('setWeightGoal', {
              expectedGoal: initial.expected,
              weightGoal: remove ? null : { startKg, targetKg, basis },
            })
            close()
          } catch (failure) {
            setError(failure.code === 'conflict' ? 'goal.conflict' : 'goal.error')
            setBusy(false)
          }
        }

        const field = (label, value, change, focus) => h('label', { className: 'diet-label' },
          text(label), h('input', {
            className: 'diet-input', inputMode: 'decimal', autoComplete: 'off', autoFocus: focus,
            value, disabled: busy, placeholder: '0.0',
            onChange: event => { change(event.target.value); setError(null) },
          }), text('weight.unit'))

        return h('form', {
          className: 'diet-goal-form',
          onSubmit: event => { event.preventDefault(); if (!confirm) void save(false) },
          onKeyDown: event => {
            if (!busy && event.key === 'Escape') {
              event.preventDefault()
              confirm ? setConfirm(false) : close()
            }
          },
        },
        confirm ? h('div', { className: 'diet-field' },
          h('span', { className: 'diet-sub' }, text('goal.confirm')),
          h('button', { type: 'button', className: 'diet-btn', disabled: busy, autoFocus: true,
            onClick: () => setConfirm(false) }, text('checkin.cancel')),
          h('button', { type: 'button', className: 'diet-linkbtn', disabled: busy,
            onClick: () => void save(true) }, text('goal.remove')),
        ) : h(React.Fragment, null,
          h('div', { className: 'diet-field' },
            h('span', { className: 'diet-label' }, text('goal.basis')),
            h('div', { className: 'diet-seg', role: 'group', 'aria-label': text('goal.basis') },
              [...WEIGHT_PERIODS, 'latest'].map(key => h('button', {
                type: 'button', key, 'data-active': key === basis, 'aria-pressed': key === basis, disabled: busy,
                onClick: () => { setBasis(key); setError(null) },
              }, basisName(key))))),
          h('div', { className: 'diet-field' },
            field('goal.start', startValue, setStart, !startValue),
            field('goal.target', target, setTarget, !!startValue),
            first ? h('button', { type: 'button', className: 'diet-linkbtn', disabled: busy,
              onClick: () => { setStart(null); setError(null) } },
            `${text('goal.import')} · ${slotLabel(first)} · ${formatWeight(first.weightKg)} kg`) : null),
          h('p', { className: 'diet-hint' }, text('goal.hint')),
          h('div', { className: 'diet-goal-row' },
            initial.expected && !initial.fresh ? h('button', { type: 'button', className: 'diet-linkbtn', disabled: busy,
              onClick: () => { setConfirm(true); setError(null) } }, text('goal.remove')) : h('span'),
            h('div', { className: 'diet-field' },
              h('button', { type: 'button', className: 'diet-btn', disabled: busy, onClick: close }, text('checkin.cancel')),
              h('button', { type: 'submit', className: 'diet-primary', disabled: busy }, text(busy ? 'weight.saving' : 'goal.save'))))),
        error ? h('div', { role: 'alert', className: 'diet-error' }, text(error)) : null)
      }

      function GoalProgress({ goal, progress }) {
        const { current, percent, remainingKg, reached, changeKg } = progress
        const metric = (key, kg) => h('div', { className: 'diet-sub' }, text(key),
          h('strong', null, kg == null ? '—' : formatWeight(kg), kg == null ? null : h('small', null, ' kg')))
        const change = !changeKg ? text('goal.same') : text(changeKg < 0 ? 'goal.lost' : 'goal.gained', {
          n: formatWeight(Math.abs(changeKg)),
        })
        return h(React.Fragment, null,
          h('div', { className: 'diet-goal-metrics' },
            metric('goal.start', goal.startKg), metric('goal.current', current?.weightKg), metric('goal.target', goal.targetKg)),
          current ? h('div', {
            className: 'diet-goal-track', role: 'progressbar', 'aria-label': text('goal.title'),
            'aria-valuenow': percent, 'aria-valuemin': 0, 'aria-valuemax': 100,
          }, h('div', { className: 'diet-goal-fill', style: { width: `${percent}%` } })) : null,
          h('div', { className: 'diet-goal-row diet-sub', role: 'status' },
            h('span', null, `${text('goal.basis')} · ${basisName(goal.basis)}`,
              current ? ` · ${goal.basis === 'latest' ? slotLabel(current) : formatLongDate(current.date, localeId())}` : null),
            current ? h('span', { className: reached ? 'diet-goal-complete' : '' },
              `${change} · ${reached ? text('goal.done') : text('goal.left', { n: formatWeight(remainingKg) })} · `,
              h('strong', null, `${percent}%`)) : text('goal.wait')))
      }

      function GoalCard({ state, send }) {
        const goal = state.settings.weightGoal ?? null
        const progress = state.goalProgress
        const [editor, setEditor] = useState(null)
        const trigger = useRef(null)
        const open = (fresh) => {
          const basis = goal?.basis ?? (state.weights.some(r => r.period === 'morning') || !state.weights.length ? 'morning' : 'evening')
          const startKg = fresh ? progress.current.weightKg : goal?.startKg
          setEditor({ expected: goal, fresh, basis, start: startKg == null ? null : formatWeight(startKg),
            target: !fresh && goal ? formatWeight(goal.targetKg) : '' })
        }
        const close = () => {
          setEditor(null)
          requestAnimationFrame(() => trigger.current?.focus())
        }
        return h('section', { className: 'diet-card diet-goal', 'aria-label': text('goal.title') },
          h('div', { className: 'diet-goal-row' },
            h('div', { className: 'diet-field' },
              h('h2', { className: 'diet-card-title diet-goal-title' },
                h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
                  strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
                  h('path', { d: 'M5 21V4c6-5 9 4 15 0v10c-6 4-9-5-15 0' })), text('goal.title')),
              progress === undefined ? h('span', { className: 'diet-sub' }, text('goal.restart')) :
                !goal && !editor ? h('span', { className: 'diet-sub' }, text('goal.intro')) : null),
            progress !== undefined && !editor ? h('div', { className: 'diet-field' },
              h('button', { type: 'button', ref: trigger, className: goal ? 'diet-linkbtn' : 'diet-btn',
                onClick: () => open(false) }, text(goal ? 'goal.edit' : 'goal.create')),
              progress?.reached ? h('button', { type: 'button', className: 'diet-btn', onClick: () => open(true) }, text('goal.new')) : null) : null),
          editor ? h(GoalEditor, { initial: editor, weights: state.weights, send, close }) :
            goal && progress ? h(GoalProgress, { goal, progress }) : null)
      }

      function WeightCard({ state, send }) {
        const [showGoal, setShowGoal] = useState(true)
        const targetKg = state.settings.weightGoal?.targetKg ?? null
        const readOnly = state.supportsWeightPeriods !== true
        const [range, setRange] = useState('30')
        const [selectedDate, setSelectedDate] = useState(state.today)
        const [period, setPeriod] = useState('evening')
        const inputRef = useRef(null)
        const [value, setValue] = useState('')
        const [seededKey, setSeededKey] = useState(null)
        const [baseline, setBaseline] = useState(null)
        const [dirty, setDirty] = useState(false)
        const drafts = useRef(new Map())
        const previousToday = useRef(state.today)
        const [busy, setBusy] = useState(false)
        const [message, setMessage] = useState(null)
        const [historyOpen, setHistoryOpen] = useState(false)
        const [armedDelete, setArmedDelete] = useState(null)
        const armedKey = armedDelete === null ? null : slotKey(armedDelete)
        const [editKey, setEditKey] = useState(null)
        const [deleting, setDeleting] = useState(null)
        const deleteConfirmRef = useRef(null)
        const deleteTriggerRef = useRef(null)
        const historyButtonRef = useRef(null)

        useEffect(() => {
          if (armedDelete === null) return
          const current = state.weights.find((record) => slotKey(record) === armedKey)
          if (!matchesWeightBase(armedDelete, current)) setArmedDelete(null)
        }, [armedDelete, armedKey, state.weights])

        useEffect(() => {
          if (armedDelete !== null) deleteConfirmRef.current?.focus()
        }, [armedDelete])

        const today = state.today
        const selectedKey = slotKey({ date: selectedDate, period })
        const selectedRecord = state.weights.find(record => slotKey(record) === selectedKey)
        const conflicted = seededKey === selectedKey && !matchesWeightBase(baseline, selectedRecord)
        const latest = state.weights.at(-1) ?? null
        const periodLabel = text(`weight.${period}`)

        useEffect(() => {
          if (editKey !== selectedKey || seededKey !== selectedKey) return
          inputRef.current?.focus()
          inputRef.current?.select()
          setEditKey(null)
        }, [editKey, selectedKey, seededKey])

        const selectSlot = (date, nextPeriod) => {
          if (date === selectedDate && nextPeriod === period) return
          if (dirty) drafts.current.set(selectedKey, { value, baseline, dirty: true })
          else drafts.current.delete(selectedKey)
          setSelectedDate(date)
          setPeriod(nextPeriod)
        }

        useEffect(() => {
          if (previousToday.current === today) return
          const oldToday = previousToday.current
          previousToday.current = today
          // Keep a pending draft on yesterday's date when midnight passes.
          if (selectedDate === oldToday && !dirty) setSelectedDate(today)
        }, [today, selectedDate, dirty])

        useEffect(() => {
          if (seededKey !== selectedKey) {
            const draft = drafts.current.get(selectedKey)
            const keepDraft = draft?.dirty === true
            setSeededKey(selectedKey)
            setValue(keepDraft ? draft.value : selectedRecord === undefined ? '' : formatWeight(selectedRecord.weightKg))
            setBaseline(keepDraft ? draft.baseline : weightBase(selectedRecord))
            setDirty(keepDraft)
            setMessage(keepDraft ? { kind: 'ok', text: text('weight.draft') } : null)
            setArmedDelete(null)
          } else if (!dirty && !matchesWeightBase(baseline, selectedRecord)) {
            // A background refresh can safely update an untouched editor.
            setBaseline(weightBase(selectedRecord))
            setValue(selectedRecord === undefined ? '' : formatWeight(selectedRecord.weightKg))
          }
        }, [selectedKey, selectedRecord, seededKey, dirty, baseline])

        const save = async () => {
          if (readOnly || busy || deleting !== null || seededKey !== selectedKey) return
          if (conflicted) {
            setMessage({ kind: 'error', text: text('weight.conflict') })
            return
          }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) || selectedDate > today) {
            setMessage({ kind: 'error', text: text('weight.dateInvalid') })
            return
          }
          const parsed = parseWeightInput(value)
          if (parsed.error !== undefined) {
            setMessage({ kind: 'error', text: text(parsed.error) })
            return
          }
          setBusy(true)
          setMessage(null)
          try {
            const saved = await send('saveWeight', {
              date: selectedDate,
              period,
              weightKg: parsed.value,
              expectedUpdatedAt: baseline?.updatedAt ?? null,
              expectedWeightKg: baseline?.weightKg ?? null,
            })
            setBaseline(weightBase(saved.weights.find((record) => slotKey(record) === selectedKey)))
            setDirty(false)
            drafts.current.delete(selectedKey)
            setValue(formatWeight(parsed.value))
            setMessage({
              kind: 'ok',
              text: text('weight.saved', { date: slotLabel({ date: selectedDate, period }) }),
            })
          } catch (error) {
            setMessage({ kind: 'error', text: ActionError(error, 'save') })
          } finally {
            setBusy(false)
          }
        }

        const remove = async (current) => {
          if (readOnly || deleting !== null || busy) return
          const key = slotKey(current)
          setDeleting(key)
          setMessage(null)
          try {
            await send('deleteWeight', {
              date: current.date,
              period: current.period,
              expectedUpdatedAt: current?.updatedAt ?? null,
              expectedWeightKg: current?.weightKg ?? null,
            })
            setArmedDelete(null)
            drafts.current.delete(key)
            if (key === selectedKey) {
              setValue('')
              setBaseline(null)
              setDirty(false)
            }
            setMessage({ kind: 'ok', text: text('weight.deleted', { date: slotLabel(current) }) })
            requestAnimationFrame(() => historyButtonRef.current?.focus())
          } catch (error) {
            setMessage({ kind: 'error', text: ActionError(error, 'delete') })
          } finally {
            setDeleting(null)
          }
        }

        const ranges = [
          ['7', text('weight.range.7')],
          ['30', text('weight.range.30')],
          ['90', text('weight.range.90')],
          ['all', text('weight.range.all')],
        ]

        const history = state.weights.slice().reverse()

        return h(
          'section',
          { className: 'diet-card', 'aria-label': text('weight.title') },
          h(
            'div',
            { className: 'diet-card-head' },
            h('h2', { className: 'diet-card-title' }, text('weight.title')),
            h(
              'div',
              { className: 'diet-seg', role: 'group', 'aria-label': text('weight.title') },
              ranges.map(([key, label]) =>
                h(
                  'button',
                  {
                    key,
                    type: 'button',
                    'data-active': range === key ? 'true' : 'false',
                    'aria-pressed': range === key ? 'true' : 'false',
                    onClick: () => setRange(key),
                  },
                  label,
                ),
              ),
            ),
          ),
          readOnly ? h('p', { className: 'diet-notice', role: 'status' }, text('weight.restart')) : null,
          h(
            'p',
            { className: 'diet-latest' },
            `${text('weight.latest')} `,
            latest === null
              ? h('span', null, text('weight.none'))
              : h(
                  'span',
                  null,
                  h('strong', null, `${formatWeight(latest.weightKg)} kg`),
                  ` · ${slotLabel(latest)}`,
                ),
          ),
          h('div', { className: 'diet-weight-legend' },
            WEIGHT_PERIODS.map(key => h('span', { key, className: 'diet-key', 'data-period': key }, text(`weight.${key}`))),
            targetKg === null ? null : h('button', {
              type: 'button', className: 'diet-key diet-goal-toggle', 'aria-pressed': showGoal,
              title: text('goal.toggle'), onClick: () => setShowGoal(value => !value),
            }, `${text('goal.line')} ${formatWeight(targetKg)} kg`,
            h('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
              strokeWidth: 1.7, strokeLinecap: 'round', 'aria-hidden': true },
              h('path', { d: 'M2 12Q12 -2 22 12Q12 26 2 12Z' }),
              h('circle', { cx: 12, cy: 12, r: 3 }),
              showGoal ? null : h('path', { d: 'M3 3L21 21' })))),
          h(TrendChart, {
            targetKg: showGoal ? targetKg : null,
            points: state.weights,
            range,
            today,
            emptyLabel: state.weights.length === 0 ? text('chart.empty') : text('weight.rangeEmpty'),
          }),
          h('p', { className: 'diet-caption' }, text('chart.caption')),
          h(
            'div',
            { className: 'diet-editor' },
            h('div', { className: 'diet-field' },
              h('span', { className: 'diet-label' }, text('weight.period')),
              h('div', { className: 'diet-seg', role: 'group', 'aria-label': text('weight.period') },
                WEIGHT_PERIODS.map(key => h('button', {
                  key,
                  type: 'button',
                  disabled: busy || deleting !== null,
                  'data-active': period === key,
                  'aria-pressed': period === key,
                  onClick: () => selectSlot(selectedDate, key),
                }, text(`weight.${key}`))))),
            h(
              'label',
              { className: 'diet-date-field' },
              text('weight.dateLabel'),
              h('input', {
                className: 'diet-date-input',
                type: 'date',
                max: today,
                value: selectedDate,
                disabled: busy || deleting !== null,
                onChange: (event) => selectSlot(event.target.value, period),
              }),
            ),
            h(
              'div',
              { className: 'diet-field' },
              h(
                'label',
                { className: 'diet-label' },
                `${text(selectedDate === today ? 'weight.todayLabel' : 'weight.pastLabel')} · ${periodLabel}`,
                h('input', {
                  ref: inputRef,
                  className: 'diet-input',
                  type: 'text',
                  inputMode: 'decimal',
                  autoComplete: 'off',
                  value,
                  placeholder: text('weight.placeholder'),
                  disabled: readOnly || busy || deleting !== null,
                  onChange: (event) => {
                    setValue(event.target.value)
                    setDirty(true)
                    setMessage(null)
                  },
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void save()
                    }
                  },
                }),
              ),
              h('span', { className: 'diet-unit' }, text('weight.unit')),
              h(
                'button',
                {
                  type: 'button',
                  className: 'diet-primary',
                  disabled: readOnly || busy || deleting !== null || conflicted,
                  onClick: () => void save(),
                },
                busy
                  ? text('weight.saving')
                  : selectedRecord === undefined ? text('weight.save') : text('weight.update'),
              ),
            ),
            selectedRecord !== undefined && !busy
              ? h(
                  'p',
                  { className: 'diet-hint' },
                  `${slotLabel(selectedRecord)} · ${formatWeight(selectedRecord.weightKg)} kg`,
                )
              : null,
            conflicted && dirty
              ? h(
                  'div',
                  { className: 'diet-conflict' },
                  h('span', { className: 'diet-error', role: 'alert' }, text('weight.conflict')),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'diet-btn',
                      onClick: () => {
                        drafts.current.delete(selectedKey)
                        setBaseline(weightBase(selectedRecord))
                        setValue(selectedRecord === undefined ? '' : formatWeight(selectedRecord.weightKg))
                        setDirty(false)
                        setMessage(null)
                      },
                    },
                    text('weight.loadLatest'),
                  ),
                )
              : null,
            message === null
              ? null
              : h(
                  'p',
                  {
                    className: message.kind === 'error' ? 'diet-error' : 'diet-ok',
                    role: message.kind === 'error' ? 'alert' : 'status',
                  },
                  message.text,
                ),
          ),
          h(
            'div',
            { className: 'diet-history' },
            h(
              'button',
              {
                type: 'button',
                className: 'diet-linkbtn',
                ref: historyButtonRef,
                'aria-expanded': historyOpen ? 'true' : 'false',
                onClick: () => setHistoryOpen((open) => !open),
              },
              historyOpen ? text('weight.historyHide') : text('weight.history'),
            ),
            historyOpen
              ? history.length === 0
                ? h('p', { className: 'diet-hint', style: { marginTop: '7px' } }, text('weight.historyEmpty'))
                : h(
                    'ul',
                    { className: 'diet-history-list' },
                    history.map((record) =>
                      h(
                        'li',
                        { key: slotKey(record), className: 'diet-history-row' },
                        h('span', { className: 'diet-history-date' }, slotLabel(record)),
                        h('span', { className: 'diet-history-weight' }, `${formatWeight(record.weightKg)} kg`),
                        h(
                          'span',
                          { className: 'diet-history-actions' },
                          h('button', {
                            type: 'button',
                            className: 'diet-linkbtn',
                            disabled: readOnly || busy || deleting !== null,
                            'aria-label': `${text('weight.edit')} ${slotLabel(record)}`,
                            onClick: () => {
                              setArmedDelete(null)
                              selectSlot(record.date, record.period)
                              setEditKey(slotKey(record))
                            },
                          }, text('weight.edit')),
                          h(
                            'button',
                            {
                              type: 'button',
                              ref: armedKey === slotKey(record) ? deleteTriggerRef : null,
                              className: 'diet-linkbtn',
                              'aria-expanded': armedKey === slotKey(record) ? 'true' : 'false',
                              'aria-label': `${text('weight.delete')} ${slotLabel(record)}`,
                              disabled: readOnly || busy || deleting !== null,
                              onClick: () => setArmedDelete(record),
                            },
                            text('weight.delete'),
                          ),
                        ),
                        armedKey === slotKey(record)
                          ? h(
                                'span',
                                { className: 'diet-confirm' },
                                text('weight.deleteConfirm', { date: slotLabel(armedDelete), value: formatWeight(armedDelete.weightKg) }),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'diet-btn',
                                    ref: deleteConfirmRef,
                                    disabled: readOnly || busy || deleting !== null,
                                    onClick: () => void remove(armedDelete),
                                  },
                                  text('weight.deleteYes'),
                                ),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'diet-btn',
                                    'aria-disabled': deleting !== null ? 'true' : undefined,
                                    onClick: () => {
                                      if (deleting !== null) return
                                      setArmedDelete(null)
                                      deleteTriggerRef.current?.focus()
                                    },
                                  },
                                  text('checkin.cancel'),
                                ),
                              )
                            : null,
                      ),
                    ),
                  )
              : null,
          ),
        )
      }

      function DietPage() {
        useLocaleVersion()
        const scheme = useScheme()
        const [state, setState] = useState(null)
        const [error, setError] = useState(null)
        const [view, setView] = useState(null)
        // Mutations and reads share one page; a slow read must never overwrite
        // the result of a newer write.
        const requestSeq = useRef(0)
        const pendingMutations = useRef(0)

        const reload = useCallback(async () => {
          if (pendingMutations.current > 0) return
          const seq = ++requestSeq.current
          try {
            const response = await fetch('/api/diet', {
              method: 'GET',
              headers: { accept: 'application/json' },
              cache: 'no-store',
            })
            const data = await response.json().catch(() => null)
            if (seq !== requestSeq.current) return
            if (data !== null && data.ok === true) {
              setState(normalizeDietState(data))
              setError(null)
            } else {
              setError(data !== null && typeof data === 'object' ? data : { code: 'io' })
            }
          } catch {
            if (seq === requestSeq.current) setError({ code: 'io' })
          }
        }, [])

        const send = useCallback(async (action, payload) => {
          const seq = ++requestSeq.current
          pendingMutations.current += 1
          try {
            const response = await fetch('/api/diet', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ action, ...(payload ?? {}) }),
            })
            const data = await response.json().catch(() => null)
            if (data === null || data.ok !== true) throw requestError(data)
            const next = normalizeDietState(data)
            if (seq === requestSeq.current) {
              setState(next)
              setError(null)
            }
            return next
          } finally {
            pendingMutations.current -= 1
            // The Host serializes writes; reconcile overlapping requests with
            // its final state, even when the last browser request failed.
            if (pendingMutations.current === 0) void reload()
          }
        }, [reload])

        useEffect(() => {
          void reload()
        }, [reload])

        // Re-derive "today" after midnight, sleep/resume, or a window focus.
        // A focus also picks up writes from another window sharing this Host.
        useEffect(() => {
          const refreshIfDayChanged = () => {
            if (state !== null && state.today !== keyOfDate()) void reload()
          }
          const onFocus = () => void reload()
          const onVisibility = () => {
            if (document.visibilityState === 'visible') void reload()
          }
          const timer = window.setInterval(refreshIfDayChanged, 30_000)
          const syncTimer = window.setInterval(() => {
            if (document.visibilityState === 'visible') void reload()
          }, 60_000)
          window.addEventListener('focus', onFocus)
          document.addEventListener('visibilitychange', onVisibility)
          return () => {
            window.clearInterval(timer)
            window.clearInterval(syncTimer)
            window.removeEventListener('focus', onFocus)
            document.removeEventListener('visibilitychange', onVisibility)
          }
        }, [reload, state])

        const viewValue = view ?? (state === null ? null : monthOfKey(state.today))
        const monthPrefix =
          viewValue === null ? '' : `${viewValue.year}-${pad2(viewValue.month)}`
        const monthCount =
          state === null ? 0 : state.checkins.filter((key) => key.startsWith(monthPrefix)).length
        const currentMonth =
          viewValue === null || state === null
            ? true
            : viewValue.year === monthOfKey(state.today).year &&
              viewValue.month === monthOfKey(state.today).month

        const header = h(
          'header',
          { className: 'diet-header' },
          h(
            'div',
            { className: 'diet-brand' },
            h(BrandIcon, { scheme }),
            h(
              'div',
              { className: 'diet-brand-text' },
              h('h1', { className: 'diet-brand-title' }, text('entry.label')),
              h('p', { className: 'diet-brand-slogan' }, text('page.slogan')),
              h('p', { className: 'diet-brand-desc' }, text('page.intro')),
            ),
          ),
          h(
            'div',
            { className: 'diet-stats' },
            h(
              'div',
              { className: 'diet-stat' },
              h('div', { className: 'diet-stat-label' }, text('stats.total')),
              h(
                'div',
                { className: 'diet-stat-value' },
                state === null ? '—' : String(state.checkins.length),
                state === null
                  ? null
                  : h('small', null, text(state.checkins.length === 1 ? 'stats.unitOne' : 'stats.unit')),
              ),
            ),
            h(
              'div',
              { className: 'diet-stat' },
              h(
                'div',
                { className: 'diet-stat-label' },
                currentMonth ? text('stats.month') : text('stats.monthOther'),
              ),
              h(
                'div',
                { className: 'diet-stat-value' },
                state === null ? '—' : String(monthCount),
                state === null ? null : h('small', null, text(monthCount === 1 ? 'stats.unitOne' : 'stats.unit')),
              ),
            ),
          ),
        )

        const loadErrorLabel = (failure) =>
          failure.code === 'corrupt'
            ? text('data.corrupt', { file: failure.path ?? '' })
            : failure.code === 'unsupported'
              ? text('data.unsupported')
              : failure.code === 'io'
                ? text('data.io')
                : text('state.error')

        const body =
          state === null
            ? h(
                'section',
                { className: 'diet-card' },
                error !== null
                  ? h(
                      'div',
                      { className: 'diet-banner', role: 'alert' },
                      h('div', { className: 'diet-banner-text' }, loadErrorLabel(error)),
                      h(
                        'button',
                        { type: 'button', className: 'diet-btn', onClick: () => void reload() },
                        text('state.retry'),
                      ),
                    )
                  : h('p', { className: 'diet-noscript' }, text('state.loading')),
              )
            : h(
                'div',
                { className: 'diet-grid' },
                h(
                  'div',
                  { className: 'diet-col' },
                  h(CalendarCard, {
                    state,
                    view: viewValue,
                    setView,
                    send,
                  }),
                ),
                h('div', { className: 'diet-col' }, h(WeightCard, { state, send })),
              )

        const notices = []
        if (error !== null && state !== null) {
          notices.push(
            h(
              'div',
              { key: 'load-error', className: 'diet-banner', role: 'alert' },
              h('div', { className: 'diet-banner-text' }, loadErrorLabel(error)),
              h(
                'button',
                { type: 'button', className: 'diet-btn', onClick: () => void reload() },
                text('state.retry'),
              ),
            ),
          )
        }
        if (state !== null) {
          for (const warning of state.warnings ?? []) {
            const label = WarningText(warning)
            if (label === null) continue
            notices.push(
              h(
                'div',
                { key: `${warning.kind ?? ''}-${warning.code}`, className: 'diet-notice' },
                label,
              ),
            )
          }
        }

        return h(
          'div',
          { className: 'diet-page', 'data-scheme': scheme },
          h('style', null, STYLE),
          h(
            'div',
            { className: 'diet-shell' },
            header,
            ...notices,
            state !== null ? h(GoalCard, { key: 'weight-goal', state, send }) : null,
            body,
            h(
              'footer',
              { className: 'diet-footer' },
              h('span', { className: 'diet-dot' }),
              text('footer.local'),
            ),
          ),
        )
      }

      return { DietPage }
    }

    return {
      inject: ['slots', 'locale', 'theme'],
      apply(ctx) {
        // Own the dictionary for this Client lifetime, so a hot replacement
        // can register revised copy after disposal. Older page generations may
        // leave a registration behind; they must not prevent slot activation.
        ctx.effect(() => {
          try {
            return ctx.locale.register('diet', DICT)
          } catch (error) {
            if (!/already/.test(String(error?.message ?? error))) throw error
            return () => {}
          }
        }, 'diet: locale')

        const bound = ctx.locale.bind('diet')
        const text = (key, params) => {
          let value = String(bound(key))
          for (const [name, replacement] of Object.entries(params ?? {})) {
            value = value.split(`{${name}}`).join(String(replacement))
          }
          return value
        }
        const localeId = () => {
          try {
            return String(ctx.locale.getLocale()?.active ?? 'en')
          } catch {
            return 'en'
          }
        }

        const { DietPage } = createComponents(ctx, text, localeId)

        const PanelEntry = ({ size, active }) =>
          h(
            'span',
            {
              style: { display: 'inline-flex', color: active === true ? 'currentColor' : 'inherit' },
            },
            h(DietGlyph, { size }),
          )

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: 'diet',
              order: 42,
              label: () => bound('entry.label'),
            },
            PanelEntry,
          ),
        )

        ctx.slots.inject('main', () =>
          ctx.slots.register(
            {
              name: 'main',
              key: 'diet',
            },
            DietPage,
          ),
        )
      },
    }
  },
})
