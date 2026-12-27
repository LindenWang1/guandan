import { BIG_JOKER, type Card, isWild, rankLabel, SMALL_JOKER, type Suit } from "@/lib/cards";
import type { Combo } from "@/lib/combos";
import type { SeatId } from "@/lib/finish";
import { PLAY_URL } from "@/lib/ladder";
import type { Copy } from "./en";

const SUIT_NAMES: Record<Suit, string> = { spades: "黑桃", hearts: "红桃", clubs: "梅花", diamonds: "方块", joker: "" };

const JOKER_NAMES: Record<number, string> = { [SMALL_JOKER]: "小王", [BIG_JOKER]: "大王" };

const rankName = (rank: number) => JOKER_NAMES[rank] ?? rankLabel(rank);

function cardName(card: Card, level?: number) {
  if (card.suit === "joker") return rankName(card.rank);
  const name = `${SUIT_NAMES[card.suit]} ${rankLabel(card.rank)}`;
  return level !== undefined && isWild(card, level) ? `${name}，逢人配` : name;
}

const run = (combo: Combo) => `${rankLabel(combo.low ?? 0)} 到 ${rankLabel(combo.high ?? 0)}`;

const COMBO_NAMES: Record<Combo["kind"], (combo: Combo) => string> = {
  single: (combo) => `单张 ${rankName(combo.rank ?? 0)}`,
  pair: (combo) => `一对 ${rankName(combo.rank ?? 0)}`,
  triple: (combo) => `三张 ${rankName(combo.rank ?? 0)}`,
  fullHouse: (combo) => `三带二，三张 ${rankName(combo.rank ?? 0)}`,
  straight: (combo) => `顺子，${run(combo)}`,
  tube: (combo) => `连对，${run(combo)}`,
  plate: (combo) => `钢板，${run(combo)}`,
  bomb: (combo) => `${combo.size} 张 ${rankName(combo.rank ?? 0)} 的炸弹`,
  straightFlush: (combo) => `同花顺，到 ${rankLabel(combo.high ?? 0)}`,
  jokerBomb: () => "天王炸",
};

const PLAYER_NAMES: Record<SeatId, string> = { you: "你", right: "River", partner: "Jade", left: "Lotus" };
const signedLevels = (levels: number) => `${levels < 0 ? "−" : "+"}${Math.abs(levels).toFixed(2)}`;

const SEAT_NAMES: Record<SeatId, string> = { you: "你", right: "下家", partner: "搭档", left: "上家" };

export const zh: Copy = {
  locale: "zh",
  meta: {
    title: "掼蛋：打开浏览器就能玩，完全免费",
    description: "在浏览器里和五个难度的 AI 打掼蛋，最强的一档靠自我对弈调校而成。也可以自己搭建服务器，和朋友开私人房间。",
  },
  switchLanguage: { label: "English", lang: "en", locale: "en" },
  playUrl: `${PLAY_URL}?lang=zh`,
  header: {
    skip: "跳到正文",
    brand: "掼蛋",
    sectionsLabel: "栏目",
    nav: [
      { to: "#try", label: "入门" },
      { to: "#hand", label: "打一局" },
      { to: "/endgames", label: "残局" },
      { to: "/rules", label: "规则" },
      { to: "#ai", label: "AI 对手" },
      { to: "#together", label: "约人开局" },
    ],
    pages: [
      { to: "/", label: "首页" },
      { to: "/endgames", label: "残局" },
      { to: "/rules", label: "规则" },
    ],
    footerLabel: "页面",
    playHand: "打一局",
    source: "GitHub 上的源代码",
    openMenu: "打开栏目菜单",
    closeMenu: "关闭栏目菜单",
  },
  playMenu: {
    trigger: "开始游戏",
    label: "更多玩法",
    practice: { label: "和 AI 练习", detail: "五个难度，从入门到神经网络" },
    room: { label: "搭建私人房间", detail: "部署一个免费服务器，再分享房间码" },
    source: { label: "查看源代码", detail: "规则、AI 和服务器都在 GitHub 上" },
  },
  rules: {
    trigger: "玩法说明",
    title: "玩法说明",
    close: "关闭玩法说明",
    intro: "第一次上桌需要的规则都在这里，更细的部分边打边学就好。",
    shortcutBefore: "随时按",
    shortcutAfter: "可以再次打开。",
    items: [
      {
        title: "牌桌",
        body: "四人分两队，搭档相对而坐。按逆时针顺序出牌，两副牌洗在一起，每人发 27 张。",
      },
      {
        title: "轮到你",
        body: "出同样牌型但更大的牌，或者出炸弹，也可以选择不出。其他人都不出时清桌，由最后出牌的人重新领出；如果他的牌已经出完，就由搭档接风领出。",
      },
      {
        title: "级牌与逢人配",
        body: "两队都从 2 打到 A，每一局打的是上一局赢家那队的级数。这个级数的牌比 A 还大，其中两张红桃是逢人配，可以当作除大小王以外的任何牌。",
      },
      {
        title: "升级",
        body: "一队两人都出完牌，这一局就结束，头游所在的一队升级：搭档拿到头游和二游升三级，头游加三游升两级，头游加末游升一级。打自己的 A 时拿到头游，并且搭档不是末游，就赢下整场比赛；三次没打过 A，要退回到 2。",
      },
      {
        title: "进贡",
        body: "下一局开始前，末游把除逢人配外最大的牌进贡给头游，头游再还一张 10 或以下的牌。如果一队包揽头游和二游，另一队两人都要进贡。需要进贡的人手里合起来有两张大王，就算抗贡，不用进贡。",
      },
    ],
    practice: "开一局练习",
    full: "查看完整规则",
  },
  cards: {
    name: cardName,
    wild: "配",
    wildShort: "配",
    joker: "王",
    combo: (combo: Combo) => COMBO_NAMES[combo.kind](combo),
  },
  story: {
    heading: "掼蛋，四人两队的纸牌游戏",
    headline: "掼蛋",
    captions: [
      {
        title: "约不齐人，也能打掼蛋",
        body: "五个难度的 AI 随时陪练，免费，也不用安装，打开就是中文界面。",
      },
      {
        title: "从江苏打到全国",
        body: "掼蛋起源于江苏，如今很多地方的公园里、手机上，都能看到有人在打。",
      },
      {
        title: "两副牌，108 张，你手里有 27 张",
        body: "牌多，组合也多。怎么理牌、怎么配牌型，是掼蛋的一大半功夫。",
      },
      {
        title: "两队对抗，搭档就坐在你对面",
        body: "按逆时针顺序出牌。输赢都是两个人一起，所以把牌权送给搭档，和出好自己的牌同样重要。",
      },
      {
        title: "你的座位已经备好",
        body: "练习完全在浏览器里运行，下次打开还能接着打。",
      },
    ],
    seats: { you: "你", partner: "搭档", opponent: "对手" },
    keepScrolling: "点一下牌可以洗牌，往下滚动开始发牌",
    tryPuzzle: "先做一道小题",
    tryFirst: "或者先做几道小题热热身",
    cta: "和 AI 打一局",
  },
  hero: {
    fanLabel: "九张展开的手牌，红桃 2 作为逢人配闪着光",
    body: "掼蛋是来自江苏的四人搭档纸牌游戏，打开浏览器就能玩。五个难度的 AI 随时陪练，免费，也不用安装，打开就是中文界面。",
    footnote: "免费开源，支持英文和简体中文。",
  },
  puzzle: {
    title: "四道小题，快速上手",
    intro: "每道题对应一条每局都会用到的规则。现在打 2，所以红桃 2 是逢人配。",
    progress: (hand: number, total: number) => `第 ${hand} 题，共 ${total} 题`,
    played: (name: string) => `${name} 出的牌`,
    youPlayed: "你出的牌",
    yourHand: "你的手牌",
    idle: "点选手里的牌，组成一手牌。",
    notCombo: "这还不是一手牌型，继续选。",
    beats: (combo: Combo) => `${COMBO_NAMES[combo.kind](combo)}，压得过桌上的牌。`,
    loses: (combo: Combo) => `${COMBO_NAMES[combo.kind](combo)}，但压不过桌上的牌。`,
    playedLesson: (lesson: string) => `已出牌。${lesson}`,
    clear: "清除",
    hint: "提示",
    play: "出牌",
    next: "下一题",
    again: "再做一遍",
    hands: [
      {
        prompt: "River 出了一对 8，用更大的对子压过它。",
        lesson: "你必须出同样的牌型，而且要更大。用 9 加逢人配 2 也可以，不过逢人配最好留到更难的时候再用。",
        wildLesson: "可以，逢人配能补成一对。不过你手里的一对 J 本来就能压过它，逢人配最好留到更难的时候再用。",
      },
      {
        prompt: "Lotus 出了 5 到 9 的顺子，可惜你缺一张 8。",
        lesson: "打 2 的时候红桃 2 是逢人配，正好顶替缺的那张 8。逢人配可以当作除大小王以外的任何牌。",
      },
      {
        prompt: "River 出了三张 Q 带一对。你凑不出更大的三带二，找找更强的出法。",
        lesson: "四张同点数的牌就是炸弹，炸弹能压过任何普通牌型。炸弹很珍贵，大多数玩家会留到局势转折时再用。",
      },
      {
        prompt: "Lotus 用四个 K 炸了回来。你的 3 看起来很小，再数一遍。",
        lesson: "炸弹之间先比张数再比点数，所以五张 3（含逢人配）能压过四个 K。什么时候该出炸弹，是打好掼蛋的一大关键。",
      },
    ],
  },
  shapes: {
    title: "可以出的十种牌型",
    intro: "领出的人决定牌型。之后的人要出同样牌型且更大的牌，或者直接出炸弹。点一个牌型看看。",
    tablist: "牌型",
    items: {
      single: { name: "单张", description: "一张牌。级牌比 A 大，只有大小王比它更大。" },
      pair: { name: "对子", description: "两张同点数的牌。王只能和同样的王配对，所以一张小王加一张大王不算对子。" },
      triple: { name: "三张", description: "三张同点数的牌。用来快速出掉中等大小的牌很方便。" },
      "full-house": { name: "三带二", description: "三张加一对。按三张的大小比较，对子是什么都可以。" },
      straight: { name: "顺子", description: "五张点数相连的牌。A 可以当最小也可以当最大，但不能从 K 接回 2。" },
      tube: { name: "连对", description: "三个相连的对子。最小的连对是 A A 2 2 3 3。" },
      plate: { name: "钢板", description: "两个相连的三张。不常见，但一次就能出掉六张牌。" },
      bomb: { name: "炸弹", description: "四张或更多同点数的牌，能压过任何普通牌型。炸弹之间先比张数，再比点数。" },
      "straight-flush": { name: "同花顺", description: "同一花色的五张顺子。它比所有五张的炸弹都大，但输给六张的炸弹。" },
      jokers: { name: "天王炸", description: "四张王一起出。全场没有牌能压过它，所以大家都盯着大小王。" },
    },
    ladderTitle: "炸弹的大小顺序",
    ladderIntro: "炸弹相碰时，顺着台阶往上数。每一级都比它左边的所有炸弹大。",
    ladder: ["四张炸弹", "五张炸弹", "同花顺", "六张炸弹", "七张炸弹", "八张炸弹", "九张炸弹", "十张炸弹", "天王炸"],
    cardCount: (count: number) => `${count} 张`,
  },
  climb: {
    title: "抢到头游，再把搭档带上",
    intro: "一队两人都出完牌，这一局就结束。头游所在的一队升级，升几级要看搭档排第几。按出完牌的顺序，依次点选玩家。",
    seatName: (seat: SeatId) => SEAT_NAMES[seat],
    places: ["头游", "二游", "三游", "末游"],
    seatLabel: (seat: SeatId, team: string, place: string | null) => `${SEAT_NAMES[seat]}，${team}，${place ?? "还有手牌"}`,
    prompts: ["点一下最先出完牌的人。", "第二个出完的是谁？", "第三个呢？"],
    yourTeam: "你们队",
    theirTeam: "对方",
    result: (yours: boolean, levels: number) => (yours ? `你们队升 ${levels} 级` : `对方升 ${levels} 级`),
    reasons: {
      3: "搭档拿下头游和二游，这是最好的结果。",
      2: "头游的搭档是三游。",
      1: "头游的搭档是末游，所以只升一级。",
    } as Record<number, string>,
    guide: { 3: "头游的搭档是二游", 2: "头游的搭档是三游", 1: "头游的搭档是末游" } as Record<number, string>,
    move: (fromRank: string, toRank: string) => `从 ${fromRank} 升到 ${toRank}`,
    tribute: (bothPay: boolean, first: SeatId, last: SeatId) =>
      bothPay
        ? "下一局进贡：输的两家各交出除逢人配外最大的牌，赢家各还一张 10 或以下的牌。"
        : `下一局进贡：${SEAT_NAMES[last]}把除逢人配外最大的牌进贡给${SEAT_NAMES[first]}，${SEAT_NAMES[first]}再还一张 10 或以下的牌。`,
    skipTribute: (bothPay: boolean, last: SeatId) =>
      bothPay ? "如果输的两家手里合起来有两张大王，就算抗贡，不用进贡。" : `如果${SEAT_NAMES[last]}手里有两张大王，就算抗贡，不用进贡。`,
    reset: "重新来",
    tableLabel: "四个座位，按出完牌的顺序点选",
    waiting: "有一队两人都出完牌后，这里会显示结果。",
    handOver: "本局结束",
    track: "级数从 2 一直打到 A",
  },
  ai: {
    title: "五个难度的 AI，一档比一档强",
    intro: "我们让每个难度和其他难度各打 1,000 局，都打 2，不进贡，每副牌都交换座位再打一遍，谁也拿不到更好的牌。把鼠标移到格子上或点一下，查看对局结果。",
    levels: {
      expert: { name: "专家", summary: "规划整手牌，记住打出的每一张牌，把炸弹留到最关键的时候。" },
      neural: { name: "神经网络", summary: "经自我对弈重新调校的专家级，再由小型神经网络修正，有时会压过自己的搭档。" },
      hard: { name: "困难", summary: "兼顾手里的牌，保护搭档的牌权，避免拆散有用的牌型。" },
      medium: { name: "中等", summary: "兼顾手里的牌，保护搭档的牌权。" },
      beginner: { name: "入门", summary: "经常随便出一手合法的牌，适合刚上手的时候。" },
    },
    versus: (name: string) => `对${name}`,
    cellLabel: (row: string, column: string, winRate: number) => `${row}对${column}：赢下 ${winRate}% 的局`,
    legend: "左侧 AI 对上方 AI 的胜率",
    dotsLabel: (wins: number) => `1,000 局中赢下 ${wins} 局，用 100 个点表示，每个点代表 10 局`,
    dotsNote: "每个点代表 10 局，填满的部分是较强一方赢下的局。",
    against: (row: string, column: string) => `${row}对${column}`,
    detailBefore: (name: string) => `是${name}在 1,000 局中的胜率，平均每局多升 `,
    detailAfter: " 级。",
  },
  hand: {
    title: "上桌打一局真牌",
    intro: "这副牌的开局由四个专家级 AI 打完。你从中途坐下，手里大约还剩十张牌。搭档和两个对手都由游戏里的 AI 来打，难度由你选。",
    levelLabel: "AI 难度",
    feltLabel: "桌布颜色",
    felts: { jade: "翡翠绿", midnight: "午夜蓝", plum: "梅子紫" },
    players: PLAYER_NAMES,
    partner: "你的搭档",
    opponent: "对手",
    cardsLeft: (count: number) => `${count} 张`,
    seatLabel: (seat: SeatId, count: number) => `${PLAYER_NAMES[seat]}，还剩 ${count} 张牌`,
    pass: "不出",
    hint: "提示",
    play: "出牌",
    yourHand: "你的手牌",
    yourLead: "桌面空了，由你领出，什么牌型都可以。",
    answer: (seat: SeatId, combo: Combo) => `${PLAYER_NAMES[seat]} 出了“${COMBO_NAMES[combo.kind](combo)}”。压过它，或者不出。`,
    partnerLeads: "这一轮是搭档 Jade 最大，通常可以不出，让搭档继续领牌。",
    cannotBeat: "你手里没有能压过它的牌，这一轮不出吧。",
    notAPlay: "这几张牌暂时还不能出。",
    ready: (combo: Combo) => `${COMBO_NAMES[combo.kind](combo)}，可以出牌。`,
    expertPasses: "换作专家级，这里会选择不出。",
    moved: (seat: SeatId, combo: Combo | null) =>
      combo ? `${PLAYER_NAMES[seat]} 出了“${COMBO_NAMES[combo.kind](combo)}”。` : `${PLAYER_NAMES[seat]} 不出。`,
    thinking: (seat: SeatId) => `${PLAYER_NAMES[seat]} 正在考虑。`,
    youAreOut: "你的牌出完了，接下来看搭档 Jade 的。",
    neuralAgrees: "神经网络也会这样打。",
    neuralDiffers: (favorite: Combo | null) =>
      favorite ? `换作神经网络，会出“${COMBO_NAMES[favorite.kind](favorite)}”。` : "换作神经网络，会选择不出。",
    agreement: (matched: number, asked: number) => `${asked} 次出牌里，你和神经网络有 ${matched} 次想到了一起。`,
    expertStandsIn: "神经网络没有加载成功，现在由专家级代打。重新选它或刷新页面，可以再试一次。",
    next: "再来一局",
    fullGame: "去打完整的牌局",
  },
  neural: {
    title: "看看一个自学掼蛋的神经网络",
    intro:
      "这是游戏里最早的神经网络，一直用到 4.2 版。它一开始只知道规则，给每一手合法出牌打分（包括不出），通过一遍又一遍和自己对打，学会该相信哪些分数。它现在就在这个页面上运行，看的正是你在上面那一桌的牌。",
    diagramLabel: (move: string, levels: number) => `网络的 966 个单元在为“${move}”打分时逐层亮起，最后得到 ${signedLevels(levels)} 级`,
    movesTitle: "它怎么看你的牌",
    movesNote: "这是你在上面那桌最近一次轮到出牌时的局面。分数是网络预计你们队这一局能升多少级，负数表示它预计会输。",
    yourHand: "你的手牌",
    toBeat: "要压过",
    pass: "不出",
    pick: "它的选择",
    score: signedLevels,
    levels: "级",
    onlyPass: "这一轮是你的搭档最大，网络总会让搭档继续领牌。",
    nothingBeats: "你手里没有能压过这一轮的牌，所以只有“不出”可以打分。",
    onlyFinish: "这一手能把牌出完，网络会直接打出，不再比较别的选择。",
    moreMoves: (count: number) => `显示全部 ${count} 种出法`,
    legend: "点越亮，说明越活跃。金线会增强下一个点，红线会减弱它。",
    loading: "正在唤醒网络",
    failed: "网络没有加载成功。",
    reload: "刷新页面",
    trainingTitle: "它是怎么训练的",
    facts: [
      { value: "120 万", label: "局自我对弈" },
      { value: "17.4 万", label: "个权重，小到可以直接在浏览器里运行" },
      { value: "56.9%", label: "对困难级的胜率" },
      { value: "3,560", label: "个决策与训练代码逐一核对" },
    ],
    body: "它用的是深度蒙特卡洛方法，和 DanZero 研究项目一样。DanZero 用 160 个 CPU 加一块 GPU 训练了 30 天，而这个网络只在几个 CPU 核心上训练了大约 8 小时。它能打赢困难级，但以每局约一级的差距输给专家级。",
    successorTitle: "现在的神经网络难度",
    successor:
      "从 4.3 版起，神经网络难度改为从专家级的打分方法出发：打分用的 65 个数是它和专家级、和自己的旧版本对打调出来的，再由一个靠自我对弈训练、只有 8,929 个权重的小型网络修正。它对上面这个网络的胜率是 86.4%。在我们的研究里，它和 DanZero 打了 1,000 场完整比赛，赢下 842 场。不过这个版本是用和 DanZero 的练习局挑出来的，也还没有和真人较量过。",
    link: "在 GitHub 上阅读研究记录",
  },
  together: {
    title: "把老牌友重新凑齐一桌",
    intro: "用免费的 Cloudflare 账号部署一份自己的游戏，就能开私人房间，把房间码发给三位朋友，大家在哪里都能一起打。少一两个人？房主可以在任何空位放一个入门到专家级的 AI。",
    seats: { partner: "搭档", left: "上家", right: "下家" } as Record<string, string>,
    addAi: (seat: string) => `在${seat}的座位添加 AI`,
    changeLevel: (level: string, seat: string) => `${seat}座位上的${level} AI，点击更换难度`,
    removeAi: (seat: string) => `移除${seat}座位上的 AI`,
    yourPartner: "你的搭档",
    opponent: "对手",
    roomCode: "房间码",
    roomCodeLabel: (code: string) => `房间码 ${code.split("").join(" ")}`,
    host: "你，房主",
    partnersOpposite: "搭档相对而坐",
    full: "这桌满了。在真正的房间里，你可以从这里发第一手牌。",
    open: (count: number) => `还有 ${count} 个空位。拿到邀请链接的朋友可以入座，你也可以添加 AI。`,
    tryIt: "试试看：添加、更换或移除 AI 玩家。",
    features: [
      "分享 8 位房间码或邀请链接就能开局，不需要注册账号。",
      "服务器会检查每一步出牌，每位玩家只会收到自己的手牌。",
      "掉线了？刷新页面就能回到原来的座位。如果有人中途离开，AI 会接着替他打。",
      "还有观战链接、表情、出牌计时和实时战绩榜。",
    ],
    lobbyAlt: "在线大厅：房主和一位困难级 AI 搭档在 A 队，B 队还有两个空位，上方是可以分享的房间码",
  },
  table: {
    title: "牌桌已经摆好",
    intro: "这就是完整的游戏，对局进行到一半的样子。一块笔记本屏幕装得下全部内容，手机上也有专门的布局。",
    shotAlt: "电脑上的游戏画面：镶金边的漆面牌桌上，一手含逢人配红桃 2 的同花顺压过了五个 5，下方是 22 张手牌",
    phoneAlt: "手机上的同一局牌，手牌分两行排在竖长的牌桌下方",
    reviewTitle: "看看这局赢在哪、输在哪",
    review:
      "本局复盘会逐一对比你的每次出牌和专家级 AI 的选择。两边不一样时，它会把两种出法各模拟很多遍，告诉你哪一种更划算，或者难分高下。",
    reviewAlt: "本局复盘：每一次出牌都与专家级 AI 对比，并展开其中一次的牌面",
    dailyTitle: "每日牌局，人人同一副牌",
    daily: "每天一副牌，所有人拿到的牌都一样，对手和搭档都是专家级 AI。当天第一次打完的成绩算数，还可以复制结果和朋友比一比。",
    detailsTitle: "需要帮忙的时候",
    details: "提示会告诉你为什么这样出，记牌器会显示哪些点数还没出完。练习时还可以放慢 AI 的速度、换一个更强的搭档，或者悔一步牌。",
    sorterTitle: "手牌想怎么理就怎么理",
    sorterIntro: "两副牌，手里的牌自然多。可以按点数或花色排序，把炸弹放到最前面，或者像很多牌友那样竖排理牌。动手试试。",
    sortModes: { dealt: "原始顺序", rank: "按点数", suit: "按花色", bombs: "炸弹优先", stack: "竖排理牌" },
    sortLabel: "整理手牌",
    sorterLabel: (mode: string) => `一手 16 张牌，${mode}`,
  },
  faq: {
    title: "第一次上桌前，大家常问的问题",
    items: [
      {
        question: "真的免费吗？",
        answer: "是的。掼蛋可以免费游玩，并以 MIT 许可证开源，每一行代码都能在 GitHub 上看到。",
      },
      {
        question: "需要注册账号吗？",
        answer: "不需要。练习进度保存在你的浏览器里；在部署好的服务器上，私人房间只需要房主分享的 8 位房间码。",
      },
      {
        question: "手机上能玩吗？",
        answer: "能。牌桌同时为手机和电脑设计，最窄 320 像素的屏幕也能完整显示，还可以用手指划过多张牌一次选中。",
      },
      {
        question: "我从没玩过，该从哪里开始？",
        answer: "先做本页上方的四道小题，接着在下面打一局。默认难度是中等，也可以换成入门。之后打开游戏里的九节课教程，剩下的自然就明白了。",
      },
      {
        question: "可以用中文玩吗？",
        answer: "可以。游戏支持英文和简体中文切换，同一桌的每位玩家可以各选各的。这个网站也有中文版。",
      },
      {
        question: "可以自己部署吗？",
        answer: "可以。代码仓库里有一份分步指南，教你用 Cloudflare 免费套餐搭建自己的版本，在线房间需要的数据库也包括在内。",
      },
    ],
  },
  endgames: {
    meta: {
      title: "掼蛋残局：三十道题，每题只有一种领牌能赢",
      description: "三十道明牌掼蛋残局。每道题都把所有出法推演到底，确认只有一种领牌能赢，其中有些连游戏里的专家级 AI 也会选错。",
    },
    title: "只有一种赢法的残局",
    intro: "所有人的牌都摊开，由你先出。让你或搭档 Jade 赶在 River 和 Lotus 之前出完牌。只有一种领牌能赢，另外三家也不会出错。",
    levelNote: "现在打 2，所以红桃 2 是逢人配。",
    puzzle: (id: number) => `第 ${id} 题`,
    today: "今日残局",
    todayShort: "今日",
    solved: "已解开",
    progress: (count: number, total: number) => `已解开 ${count} 题，共 ${total} 题`,
    tileLabel: (id: number, solved: boolean, today: boolean) =>
      [`第 ${id} 题`, today && "今日残局", solved && "已解开"].filter(Boolean).join("，"),
    openHand: (seat: SeatId) => `${PLAYER_NAMES[seat]} 的明牌`,
    toBeat: (seat: SeatId) => (seat === "you" ? "你出的牌" : `${PLAYER_NAMES[seat]} 出的牌`),
    clear: "桌面是空的",
    yourLead: "由你领出，什么牌型都可以。",
    partnerLeads: "这一轮是搭档 Jade 最大。可以让搭档继续领牌，也可以压过去。",
    hintPass: "这里不出才能赢。",
    won: { you: "你最先出完，你们队赢了。", partner: "Jade 最先出完，你们队赢了。" },
    afterMove: (moved: string, message: string) => `${moved}${message}`,
    lost: (moved: string) => `${moved}这样打下去，对方总能抢先出完。`,
    takeBack: "收回这一步",
    restart: "重新开始",
    next: "下一题",
    copyLink: "复制这道题的链接",
    copied: "链接已复制。",
    copyFailed: "没能复制链接，可以直接从地址栏复制。",
    pickerTitle: "选一道题",
    pickerIntro: "题目从易到难排列。解开的题会翻到正面，进度保存在这个浏览器里。",
    tiers: {
      warmUp: { name: "热身", note: "中等、困难和专家级都能找到正确的领牌。" },
      tricky: { name: "有点难", note: "中等、困难和专家级里，至少有一个会领错。" },
      stumpsExpert: { name: "难倒专家", note: "中等、困难和专家级全都领错，连神经网络也不例外。不过它们只看得到自己的牌，而你看得到所有人的牌。" },
    },
    teaserTitle: "你读牌能比专家级更准吗？",
    teaserBody: "这是一道明牌残局。由你先出，只有一种领牌能赢，而专家级 AI 只看自己的手牌，选了另一种。",
    teaserLink: "来解这一题",
    teaserAll: "查看全部三十题",
  },
  rulesPage: {
    meta: {
      title: "掼蛋规则：玩法、牌型大小与升级",
      description: "一页看懂掼蛋规则：发牌、十种牌型、炸弹大小、逢人配、升级和进贡，可以免费打印。",
    },
    title: "掼蛋规则",
    intro: "牌桌上要用的规则都在这一页。可以打印出来带去牌局，也可以在线打牌时开着对照。",
    print: "打印规则",
    contents: "本页内容",
    basics: "一局怎么打",
    shapes: "可以出哪些牌",
    shapesIntro: "领出的人决定牌型。之后的人要出同样牌型且更大的牌，或者出炸弹。下面的例子都是打 2 时的牌。",
    bombs: "哪个炸弹更大",
    bombsIntro: "从小到大排列。同一种炸弹之间，点数大的赢。",
    ranks: "牌的大小",
    ranksBody: (level: string) =>
      `从小到大：2 3 4 5 6 7 8 9 10 J Q K A，然后是级牌，最后是小王和大王。打 ${level} 的时候，${level} 就比 A 还大。组成顺子、连对和钢板时，每张牌都回到原来的位置。`,
    scoring: "赢了升几级",
    scoringColumns: { result: "头游的搭档排第几", levels: "升级数" },
    details: "更细的规则",
    detailItems: [
      {
        title: "谁先出牌",
        body: "第一局随机决定谁先出。之后每一局由进贡的人先出；如果两家都进贡，由贡牌较大的先出，贡牌一样大时，从头游起按逆时针数，排在前面的先出。抗贡时，由上一局的头游先出。",
      },
      {
        title: "进贡与还贡",
        body: "输的两家都进贡时，头游拿较大的一张，二游拿另一张。收到贡牌的人要还一张 10 或以下的牌；如果没有这么小的牌，可以还其他任意一张。",
      },
      {
        title: "打过 A",
        body: "最高升到 A，而且只有在打自己的 A 时才能赢下比赛。如果上一局是对方赢的，这一局打的是对方的级数，要先赢回一局。打自己的 A 时输了，或者赢了但搭档是末游，都算没打过。次数会一直累计，满三次就退回到 2。打自己的 A 时输了，而且对方头游的最后一手全是 A，也要直接退回到 2。",
      },
    ],
    practice: "学完就来练练手",
  },
  final: {
    title: "给自己发一手牌吧，AI 随时奉陪。",
    body: "想先好好学一遍的话，游戏里有九节课的教程，你的进度和战绩都保存在浏览器里。",
    play: "和 AI 打一局",
    server: "搭建自己的服务器",
    credit: "掼蛋项目，作者 Linden Wang，2026 年。MIT 许可证。",
    research: "AI 研究基于 DanZero（Lu 等，2022）和 DanZero+（Zhao 等，2023）。",
  },
  eggs: {
    fourJokers: "天王炸！全场没有牌能压过它。",
    allWild: "现在页面上的每张牌都是逢人配。再输入一次密码就能恢复。",
    allNormal: "牌都恢复原样了。",
    consoleHint: "悄悄告诉你：连点左上角的印章四次。",
  },
  toast: { dismiss: "关闭" },
  suggestion: {
    lang: "zh-Hans",
    message: "",
    accept: "",
  },
};
