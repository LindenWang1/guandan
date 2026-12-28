// Presentation-only localization. English remains the canonical UI copy and
// game/room data is never rewritten. Original text is retained per DOM node so
// switching languages preserves inputs, focus, selections and event handlers.

export const messages = {
  __proto__: null,
  Scoreboard: "战绩榜",
  "Final Scoreboard": "最终战绩",
  "Match Winners": "比赛冠军",
  "Points Earned": "累计得分",
  "Net Points": "净积分",
  "Hands Won": "获胜局数",
  "Matches Won": "获胜场数",
  "First Finishes": "头游次数",
  "Player Results": "玩家战绩",
  "Player scoreboard": "玩家战绩表",
  Player: "玩家",
  "Both partners receive a hand win. First finishes count who emptied their hand first.":
    "获胜队伍的两位玩家各记一局胜利。头游次数指最先出完手牌的次数。",
  "Net points subtract the other team's earned points. Level promotion is unchanged.":
    "净积分为本队得分减去对手得分。升级规则不变。",
  "Table totals carry into Play Again. New Game or a new room starts a fresh record.":
    "再来一场会保留本桌累计战绩。新游戏或新房间将重新记录。",
  "Back to Table": "返回牌桌",
  "Play Again": "再来一场",
  "Turn Timer": "出牌计时",
  "Time Per Turn": "每次出牌时限",
  "When Time Runs Out": "超时处理",
  "Auto-Pass": "自动不出",
  "Warn Only": "仅提醒",
  "Time Up": "已超时",
  Ready: "待开始",
  "Apply Timer": "应用计时设置",
  "Pause Timer": "暂停计时",
  "Resume Timer": "继续计时",
  "Restart Turn": "重新计时",
  "Invalid timer setting.": "计时设置无效。",
  "The turn timer expired. The table has been refreshed.":
    "出牌已超时，牌桌已刷新。",
  "During tribute, your lowest allowed card is handed back.":
    "进贡阶段超时，会自动还出你可还的最小一张牌。",
  "Auto-pass skips your turn. On an empty table, the lowest single card is played instead.":
    "超时自动不出；如果需要领出，则自动打出最小的一张单牌。",
  "Only the host controls the online timer. Practice pauses while a menu is open or the tab is hidden.":
    "联机计时由房主控制。练习模式在打开菜单或切换到其他标签页时暂停计时。",
  "Changing the duration starts a fresh countdown. Online expiry is processed when a player checks the table.":
    "修改时限会重新开始倒计时。联机超时由玩家刷新牌桌时处理。",
  "Pause Timer pauses the countdown only; players can still play.":
    "暂停计时仅暂停倒计时，玩家仍可出牌。",
  "Current table play": "当前桌面出牌",
  Played: "出牌",
  Passes: "不出",
  "Cards on Table": "本轮出牌",
  "To Play": "正在出牌",
  Passed: "已不出",
  Finished: "已出完",
  "Sound On": "音效开启",
  "Sound Off": "音效关闭",
  Volume: "音量",
  "Test Sound": "试听音效",
  "Short cues only. No background music.": "仅播放简短提示音，无背景音乐。",
  "Playing a sample turn cue.": "正在播放回合提示音。",
  "Audio is unavailable. Check your browser or device sound settings.":
    "音频不可用，请检查浏览器或设备的声音设置。",
  Undo: "撤销",
  "Undo Selection": "撤销选牌",
  "Last Play": "上次出牌",

  Settings: "设置",
  "Table Settings": "牌桌设置",
  Practice: "练习",
  "AI Difficulty": "电脑难度",
  "Partner Difficulty": "对家难度",
  "Same as Opponents": "与对手相同",
  "Want a stronger partner while you learn, or a tougher pair of opponents? Set your partner on their own here. Changes apply on each AI's next turn.":
    "想在学习时有个更强的对家，或者想让对手更难缠？可以在这里单独设置对家的难度。每个电脑玩家会在下一次出牌时生效。",
  Beginner: "入门",
  Medium: "中等",
  Hard: "困难",
  Expert: "专家",
  Neural: "神经网络",
  "Neural is the strongest level: Expert’s way of playing, retuned by playing millions of hands against itself, with a small network that adjusts every choice. It may play over its own partner to take the lead.":
    "神经网络是最强的一档：它沿用专家模式的打法，经过数百万手自我对局重新调整，再由一个小型神经网络修正每一次选择。为了拿到出牌权，它有时会压过自己的对家。",
  "The Neural AI could not load, so Expert is playing instead. Reload to try again.":
    "神经网络电脑未能加载，现由专家模式代替。刷新页面可重试。",
  "Beginner often plays a random legal move. Medium balances cards and teamwork. Hard also protects useful combinations. Expert plans its whole hand, tracks every card played, and saves bombs.":
    "入门模式经常随机出合法的牌；中等模式兼顾出牌和配合；困难模式还会保留有用的组合；专家模式会规划整手牌、记住所有已出的牌并保留炸弹。",
  "Sound & Appearance": "声音与外观",
  Keyboard: "键盘",
  "Letter Shortcuts": "字母快捷键",
  "H asks for a hint and P passes. Turn these off if you use speech input or tend to press keys by accident. Enter and Esc keep working.":
    "H 查看提示，P 不出。如果你使用语音输入或容易误按，可以关闭它们。Enter 和 Esc 仍然可用。",
  "Sound Effects": "音效",
  Off: "关闭",
  On: "开启",
  "Table Theme": "牌桌主题",
  Jade: "翡翠",
  Midnight: "午夜",
  Plum: "紫梅",
  "Card Backs": "卡背",
  Classic: "经典",
  Lattice: "格纹",
  Stars: "繁星",
  "Saved on this device. Your friends can choose their own look and sound.":
    "设置保存在此设备。好友可自行选择外观和音效。",
  "Nice Play": "好牌",
  Thanks: "谢谢",
  "Good Luck": "好运",
  Oops: "哎呀",
  Spectating: "观战",
  Spectator: "观战者",
  "Stop Watching": "退出观战",
  "Waiting for the Players": "等待玩家",
  "You can watch the table without taking a seat.": "无需占座，即可观看牌局。",
  "All hands are private. Use Played Cards to review the action.":
    "所有手牌均保密。点击已出的牌查看记录。",
  "Spectating · All hands are private. Watch the table and Played Cards.":
    "观战中 · 所有手牌均保密，可查看牌桌及出牌记录。",
  "Watching live · All hands are private.": "实时观战 · 所有手牌均保密。",
  "Live Table": "实时牌桌",
  "Keep the Table Moving": "保持牌局进行",
  "Auto-Play Absent Seats": "离线座位自动出牌",
  "After 1 Minute": "1 分钟后",
  "After 2 Minutes": "2 分钟后",
  "After 5 Minutes": "5 分钟后",
  "Only the host can change this. Bots act while another player has the room open. Reconnecting returns control immediately. If the host is away, another player can deal the next hand.":
    "仅房主可修改。只要另一位玩家仍打开房间，电脑便可代打。重连后立即恢复控制。房主离线时，其他玩家可发下一局。",
  "Invite a Spectator": "邀请观战",
  "Share a read-only link. Spectators see plays and card counts, never private hands.":
    "分享只读链接。观战者只能看到出牌与剩余张数，不能看到手牌。",
  "Copy Spectator Link": "复制观战链接",
  "Spectator link copied.": "已复制观战链接。",
  "Room settings saved.": "房间设置已保存。",
  "Spectators can only watch.": "观战者只能观看。",
  "Spectator link is invalid or expired.": "观战链接无效或已过期。",
  "Only the host can change room settings.": "仅房主可修改房间设置。",
  "Choose an available timeout.": "请选择有效的等待时间。",
  "Reloading reconnects to this seat. An absent player keeps their seat and takes control again when they reconnect.":
    "刷新可重新连接此座位。离线玩家的座位会保留，重连后恢复控制。",

  "Your Turn": "轮到你了",
  "Deal a hand to begin.": "发牌后开始游戏。",
  Paused: "已暂停",
  "Resume when you are ready.": "准备好后点击继续。",
  "Return Tribute": "请还贡",
  // Tribute markers beside each seat.
  Paid: "进贡",
  Got: "收贡",
  Returned: "还贡",
  "Got Back": "收回",
  "No Tribute": "无进贡",
  Resisted: "抗贡",
  "Big Joker": "大王",
  "Small Joker": "小王",
  "Select one card to return.": "请选择一张牌还贡。",
  "Hand Complete": "本局结束",
  "Review the result above.": "请查看上方的本局结果。",
  "You’re Out": "已出完牌",
  "Cheer on your partner.": "为搭档加油。",
  "Waiting for Your Turn": "等待你的回合",
  "You can organize your hand while you wait.": "等待时可以整理手牌。",
  "Select cards to play.": "请选择要出的牌。",
  "Match Ended": "比赛结束",
  "Find a new table to play again.": "请选择新牌桌继续游戏。",
  Reconnecting: "正在重连",
  "Your seat is saved. Reconnect to continue.": "座位已保留，请重连后继续。",
  "Confirming Your Action…": "正在确认操作…",
  "Emotes are cooling down.": "表情冷却中，请稍候。",
  Emotes: "表情",
  "Choose an Expression": "选择表情",
  Happy: "开心",
  Angry: "生气",
  Surprised: "惊讶",
  Confused: "疑惑",
  "Choose an available emote.": "请选择可用的表情。",
  "Wait a moment before sending another emote.": "请稍等片刻再发送表情。",
  "Send Flowers": "送花",
  "Thumbs Up": "点赞",
  "Pour Tea": "倒茶",
  "Throw Egg": "扔鸡蛋",
  "Throw Tomato": "扔番茄",
  "Splash Water": "泼水",
  "Give it a second before sending more.": "稍等一下再送。",
  "Choose something from the menu.": "请从菜单中选择。",
  "Choose another player at the table.": "请选择同桌的其他玩家。",
  "Other Players": "其他玩家",
  "Flowers, Eggs and Splashes": "送花、扔蛋和泼水",
  "Choose another player at the table to send them something. Turn this off to keep your table clear. Emotes still show.":
    "点选同桌玩家，就能送点东西过去。关闭后牌桌更清爽，表情仍会显示。",
  "Tip: choose another player to send flowers or throw an egg.":
    "提示：点选其他玩家，可以送花或扔鸡蛋。",
  "Played Cards": "已出的牌",
  "Filter played cards": "筛选出牌记录",
  Everyone: "全部玩家",
  "Still Out": "记牌器",
  SJ: "小王",
  BJ: "大王",
  "Cards you haven't seen yet: not in your hand and not played. The level rank sits just below the jokers.":
    "还没见到的牌：不在你手里，也还没打出。级牌排在大小王之下。",
  "Wild hearts still out:": "未出现的逢人配：",
  "Played This Hand": "本局出牌",
  "Newest first.": "最近出牌显示在前。",
  "No cards played yet.": "暂无出牌记录。",
  "Declared:": "声明：",
  Organize: "整理",
  Pause: "暂停",
  Resume: "继续",
  "Practice saved on this device.": "练习进度已保存在此设备。",
  "Practice paused. Resume when you are ready.": "练习已暂停，准备好后可继续。",
  "Practice · Session Only": "练习进度仅限本次会话",
  "Connection interrupted. Your seat is reserved.": "连接中断，座位已保留。",
  Reconnect: "重新连接",
  "Find a Table": "选择牌桌",
  "To Beat": "当前牌型",
  Matches: "比赛场数",
  Wins: "获胜场数",
  "Current Win Streak": "当前连胜",
  "Reconnect before playing.": "请重新连接后再出牌。",
  "Room unavailable. Choose another table.": "房间不可用，请选择其他牌桌。",

  "Group Selected": "组合所选牌",
  "Release Group": "拆开组合",
  "Move Group Left": "组合左移",
  "Move Group Right": "组合右移",
  "Reset Groups": "重置分组",
  "Group As": "组合牌型",
  "Grouped Cards": "已分组手牌",
  "Saved for later. Select a group name when you want to play it.":
    "组合已暂存。需要出牌时，点击组合名称即可选中。",
  "All your cards are grouped below.": "所有手牌均已移至下方分组区。",
  "Select a valid combination to group.": "请选择合法牌型进行分组。",
  "Select a valid combination to keep it together. Click a group name to select its cards.":
    "选择合法牌型后可分组保留，点击组合名称可选中整组牌。",
  Guandan: "掼蛋",
  "The Partnership Table": "四人同桌 · 搭档同行",
  "AI Practice": "人机练习",
  "Online 2v2": "在线 2 对 2",
  "How to Play": "玩法说明",
  "New Game": "新游戏",
  "Game mode": "游戏模式",
  "You + 3 AI Players": "你与 3 位电脑玩家",
  "Room Details": "房间详情",
  "Teams & Seats": "队伍与座位",
  "Team Name & Icon": "队名与图标",
  "Change team names and icons": "更改队名和图标",
  "Bring Back My Names and Icons": "恢复我的队名和图标",
  "Your names and icons are back.": "已恢复你的队名和图标。",
  "Suggest a Name": "推荐一个队名",
  "Your Team Name": "你的队名",
  "Opponents’ Team Name": "对方队名",
  "Player Name": "玩家名称",
  "Your Icon": "你的图标",
  "Name the teams, then choose a seat to change who sits there.":
    "给两队起名，再选择座位来更改玩家。",
  "Name your team and pick your icon. Everyone at the table sees them.":
    "给队伍起名并选择图标，同桌玩家都能看到。",
  "They choose their own name.": "由对方自己起名。",
  "Saved on this device.": "已保存在此设备上。",
  "Saved for everyone at the table.": "已保存，同桌玩家都能看到。",
  "Use Original Names and Icons": "恢复原来的名称和图标",
  "The original names and icons are back.": "已恢复原来的名称和图标。",
  "Bronze Coin": "铜钱",
  "Porcelain Waves": "青花海浪",
  "Jade Disc": "玉璧",
  "Red Lotus": "红莲",
  "Silver Moon": "银月",
  "Plum Blossom": "梅花",
  "Green Bamboo": "翠竹",
  "Golden Koi": "锦鲤",
  "Invalid team name.": "队名无效。",
  "Use a team name of up to 16 characters.": "队名最多 16 个字符。",
  "Choose one of the icons.": "请选择一个图标。",
  "Someone at the table has that icon. Choose another.":
    "同桌已有人使用这个图标，请换一个。",
  "You’re out, so you can see your partner’s cards.":
    "你已出完牌，可以看搭档的手牌。",
  "Your Team": "我方",
  "Your team": "我方",
  Opponents: "对方",
  You: "你",
  Partner: "搭档",
  "Your seat": "你的座位",
  "Your Hand": "你的手牌",
  "Guandan card table": "掼蛋牌桌",
  Clear: "清除",
  Hint: "提示",
  Pass: "不出",
  "Play Cards": "出牌",
  "Return Card": "还贡",
  "Sending…": "发送中…",
  "Declare Combination": "选择牌型声明",
  "Close dialog": "关闭对话框",
  "Select cards to make a combination": "选择手牌组成牌型",
  // Interactive tutorial.
  "Your Table": "你的牌桌",
  "Guandan is played by four people in two teams. Your partner sits opposite you; in AI Practice that is Jade.":
    "掼蛋由四人分两队进行。你的搭档坐在你对面；在人机练习中，搭档是 Jade。",
  "Each hand, everyone tries to play out all 27 cards. Your team wants to finish first, and ideally second too.":
    "每一局，每人都要尽快出完手中的 27 张牌。你们队要争取头游，最好二游也是自己人。",
  "Play a Combination": "出一手牌",
  "On your turn you play one combination: a single, a pair, a triple, a full house (a triple plus a pair), or a run.":
    "轮到你时，出一手牌型：单张、对子、三张、三带二（三张加一对），或者连牌。",
  "Select a full house, then press Check.":
    "请选出一手三带二，然后点击“检查”。",
  "That's a full house: three 6s with a pair of 9s.":
    "没错，这是三带二：三张 6 带一对 9。",
  "A full house is three cards of one rank plus a pair of another.":
    "三带二是三张同点数的牌，加上另一点数的一对。",
  "Beat the Table": "压过桌上的牌",
  "To follow, play the same kind of combination, higher. Otherwise pass. When three players pass in a row, the last player to play leads again.":
    "跟牌时，要出同类型且更大的牌，否则选择不出。连续三人不出时，最后出牌的人重新领出。",
  "The table shows a pair of 9s. Select a pair that beats it.":
    "桌上是一对 9。请选出一对能压过它的牌。",
  "The pair of 10s beats the 9s.": "一对 10 压过了一对 9。",
  "You need two cards of the same rank, higher than 9.":
    "需要两张同点数、且比 9 大的牌。",
  Runs: "连牌",
  "Runs use five or six cards in a row: a straight (5 ranks in a row), a tube (3 pairs in a row) or a plate (2 triples in a row). Aces can be low or high, but runs never wrap around.":
    "连牌有三种：顺子（5 个连续点数）、三连对（3 个连续对子）和钢板（2 个连续三张）。A 可以当最小或最大，但不能首尾相连。",
  "Select a straight.": "请选出一手顺子。",
  "3 to 7: a straight.": "3 到 7，是顺子。",
  "Pick five cards with ranks in a row, like 3-4-5-6-7.":
    "选出点数连续的五张牌，例如 3-4-5-6-7。",
  "Wild Cards": "逢人配",
  "Each hand is played at a level. This hand's level is 7. The two 7♥ in the deck are wild: each can stand in for any card except a joker.":
    "每局都有一个级数，本局打 7。牌中的两张红桃 7 是逢人配，可以代替除大小王以外的任意牌。",
  "Use the wild 7♥ to complete a straight.": "请用逢人配 7♥ 凑成一手顺子。",
  "The wild 7♥ fills the gap, making a straight.":
    "逢人配 7♥ 补上了空缺，组成顺子。",
  "Choose 8, 9, 10 and J, plus the wild 7♥.":
    "选 8、9、10、J，再加上逢人配 7♥。",
  Bombs: "炸弹",
  "A bomb beats any ordinary combination. From low to high: 4 of a kind, 5 of a kind, a straight flush, 6 to 10 of a kind, and finally all four jokers (天王炸).":
    "炸弹可以压过任何普通牌型。从小到大依次为：4 张、5 张、同花顺、6 到 10 张，最大的是四张王（天王炸）。",
  "Nothing ordinary in this hand beats the straight on the table. Select a bomb.":
    "你手里没有普通牌型能压过桌上的顺子。请选出一个炸弹。",
  "Four 5s make a bomb, which beats any straight.":
    "四张 5 组成炸弹，可以压过任何顺子。",
  "A bomb is four or more cards of the same rank.":
    "四张或以上同点数的牌才是炸弹。",
  "From the second hand on, the losing team pays tribute: last place gives first place their highest card (both losers pay after a 1st–2nd finish). The winner then returns a card.":
    "从第二局起，输的一方要进贡：末游把手中最大的牌交给头游（若对方拿下头游和二游，两人都要进贡）。收贡方再还一张牌。",
  "You finished first, and Lotus paid you the A♠. Select a card to return: it must be 10 or lower.":
    "你是头游，Lotus 向你进贡了 A♠。请选一张牌还贡：必须是 10 或以下。",
  "Return exactly one card.": "请只还一张牌。",
  "Good. Returning a low card keeps your strength.":
    "很好。还一张小牌，保留自己的实力。",
  "The return must be 10 or lower (and not the card you just received).":
    "还贡的牌必须是 10 或以下（且不能是刚收到的那张）。",
  "Climbing Levels": "升级",
  "Only the winning team climbs: 1st and 3rd climb 2 levels, 1st and 4th climb 1. Both teams start at 2, and the first team to win at Ace wins the match.":
    "只有赢的一方升级：头游加三游升 2 级，头游加末游升 1 级。双方都从 2 开始，先在 A 获胜的一方赢得整场比赛。",
  "You finish 1st and Jade, your partner, finishes 2nd. How many levels does your team climb?":
    "你是头游，搭档 Jade 是二游。你们队升几级？",
  "Right: a 1st–2nd finish climbs 3 levels.": "答对了：头游加二游升 3 级。",
  "Finishing 1st and 2nd is the best result there is. Try a bigger number.":
    "头游加二游是最好的结果，再试一个更大的数字。",
  "Your Tools": "实用工具",
  "Hint suggests a play; press it again for another. Sort and Stack by Rank arrange your hand. Organize holds Auto-Group, Find Bomb and Find Straight Flush. You can turn on Take Back in Settings to undo a move in practice.":
    "“提示”会推荐出牌，再点一次可查看其他选择。“排序”和“竖排理牌”用来整理手牌。“整理”中有一键理牌、找炸弹和找同花顺。在设置中开启“允许悔牌”后，练习时可以撤回一步。",
  "How to Play has the full rules whenever you need them. Ready for a real hand?":
    "完整规则随时可在“玩法说明”中查看。准备好打一局了吗？",
  Back: "上一步",
  Next: "下一步",
  Check: "检查",
  "Skip Tutorial": "跳过教程",
  "Learn to Play": "新手教程",
  "Daily Deal": "每日牌局",
  "Copy Result": "复制战绩",
  "Back to Practice": "返回练习",
  "Your first try today counts:": "今天以第一次的成绩为准：",
  "Result copied. Paste it anywhere to share.": "战绩已复制，粘贴即可分享。",
  "Share Your Result": "分享战绩",
  "Copy this:": "复制以下内容：",
  "Everyone gets these same cards today. A new deal arrives tomorrow.":
    "今天所有人拿到的都是同一副牌，明天换新牌局。",
  "On the Table": "桌上的牌",
  "Try the Interactive Tutorial": "试试互动教程",
  // Take Back (AI Practice).
  "Take Back": "悔牌",
  "Take Back Moves": "允许悔牌",
  "AI Practice only. Adds a Take Back button that returns the table to just before your last play or pass in this hand.":
    "仅限人机练习。开启后显示“悔牌”按钮，可回到本局你上一次出牌或不出之前。",
  "Return to just before your last move (AI Practice)":
    "回到你上一步之前（人机练习）",
  "Took back your last move.": "已悔牌，回到你上一步之前。",
  // Sorting and arranging the hand.
  Sort: "排序",
  "Rank: Low to High": "点数：从小到大",
  "Rank: High to Low": "点数：从大到小",
  Suit: "花色",
  "Bombs First": "炸弹优先",
  "Stack by Rank": "竖排理牌",
  "Stack cards of the same rank in columns": "同点数的牌竖向叠放",
  "Auto-Group": "一键理牌",
  "Find Bomb": "找炸弹",
  "Find Straight Flush": "找同花顺",
  "Auto-Group found nothing to group.": "一键理牌：没有可组合的牌。",
  "No bombs in your hand.": "你的手牌中没有炸弹。",
  "No straight flush in your hand.": "你的手牌中没有同花顺。",
  "Hand History": "出牌记录",
  "Around the Table": "牌局记录",
  "Your hand history begins after the deal.": "发牌后即可查看出牌记录。",
  "Your cards appear here after the deal.": "发牌后，你的手牌将在这里显示。",
  "You’re out. Cheer on your partner.": "你已出完手牌，为搭档加油！",
  "27 cards to begin": "起手 27 张",
  "108 Cards · 4 Players · 2 Teams": "108 张牌 · 4 位玩家 · 2 支队伍",
  "Nothing in your hand beats this, so it’s a pass.":
    "手里没有能压过的牌，这轮就不出吧。",
  "Dim Cards That Can’t Play": "调暗不能出的牌",
  "When there is a play to beat, the cards that could beat it stay bright.":
    "需要压牌时，能用上的牌保持明亮。",
  "Pass for Me When Nothing Beats It": "压不过时自动不出",
  "AI Practice only. You still have a moment to see the play.":
    "仅限人机练习。自动不出前会留时间让你看清桌上的牌。",
  Sound: "音效",
  "Can’t beat this play": "压不过这手牌",
  "Returning to your table…": "正在回到你的牌桌…",
  "Deal a Practice Hand": "开始练习",
  "Take your seat. Your partner is across the table.":
    "请入座，你的搭档就在对面。",
  "The table is yours.": "轮到你领出。",
  "A fresh trick. Any legal combination.": "新一轮，可领出任意合法牌型。",
  "Your lead. Play any legal combination.": "你领出，请选择任意合法牌型。",
  "A little give and take.": "进贡还贡，有来有往。",
  "Select a card of 10 or lower to return.": "选择一张 10 或以下的牌还贡。",
  "Return a card of 10 or lower.": "请还一张 10 或以下的牌。",
  "Ready to return this card.": "可以还这张牌。",
  "Match Won": "赢得比赛",
  "Back to 2": "降回 2",
  "Your partner is winning this trick. Pass to let it stand, or play over it.":
    "搭档当前领先。可以选择不出，也可以压过搭档。",
  "Waiting for tribute returns.": "等待其他玩家还贡。",
  "Your hand is ready. Waiting for the other players to return tribute.":
    "手牌已就绪，等待其他玩家还贡。",
  "The highest tribute payer will lead.": "进贡牌较大的一方先出。",
  "Create another room to play again.": "创建新房间，再来一局。",
  "Find a New Table": "创建新牌桌",
  "This match has ended. You can start a new room or practice.":
    "本场比赛已结束，可以创建新房间或进行练习。",
  "Deal Next Hand": "发下一局",
  "See Results": "查看结果",
  JOKER: "王",
  "Waiting for the host to deal.": "等待房主发牌。",
  "The failed Ace team returns to level 2.": "打 A 失败的队伍降回 2。",
  "Failed Ace team returns to level 2.": "打 A 失败的队伍降回 2。",
  "Tribute resisted: losing side holds both Big Jokers.":
    "抗贡：进贡方持有两张大王。",
  "No legal response. Pass to continue.": "没有可压过的牌，请选择不出。",
  "Reconnecting… your seat is saved": "正在重连…座位已保留",
  "Your table is waiting.": "好友入座，即刻开局。",
  "Share the code. Take a seat opposite your partner.":
    "分享房间码，与搭档相对而坐。",
  "Copy Invite Link": "复制邀请链接",
  "Open Seat": "空位",
  "Ready to play": "已准备",
  "Getting ready": "准备中",
  "Away · seat reserved": "暂时离线 · 座位已保留",
  "Invite a friend": "邀请好友",
  "Take Seat": "入座",
  "Add AI": "添加电脑",
  "Remove AI": "移除电脑",
  "Dismiss message": "关闭提示",
  "Invite a friend or add an AI": "邀请好友或添加电脑",
  "AI Level for New Seats": "新电脑玩家难度",
  "Short on players? The host can fill any open seat with an AI.":
    "人数不够？房主可以让电脑玩家坐任意空位。",
  "Team A": "A 队",
  "Team B": "B 队",
  "Seats 1 & 3": "座位 1 和 3",
  "Seats 2 & 4": "座位 2 和 4",
  "Rooms expire after 24 hours without a game action.":
    "房间连续 24 小时无游戏操作后将失效。",
  "Leave Room": "离开房间",
  "Not Ready": "取消准备",
  "I’m Ready": "我准备好了",
  "Start Match": "开始比赛",
  "The host starts when everyone is ready.": "全部准备后，由房主开始比赛。",
  "Bring Your Table Together": "邀请好友同桌",
  "Four players, two teams. Create a room or enter a friend’s code. The host can fill open seats with AI.":
    "四位玩家，两支队伍。创建房间，或输入好友的房间码。房主可以让电脑玩家填补空位。",
  "Your Name": "你的昵称",
  "Name at the table": "牌桌昵称",
  "Room Code": "房间码",
  "(to join a friend)": "（加入好友房间）",
  "8-character code": "8 位房间码",
  "Create Room": "创建房间",
  "Join Room": "加入房间",
  "Your seat stays in this browser if you reload. A match starts when all four players are ready.":
    "刷新页面后，此浏览器会保留你的座位。四位玩家全部准备后即可开始。",
  "Enter the 8-character room code.": "请输入 8 位房间码。",
  "Connecting…": "正在连接…",
  "Share your room code with three friends.": "将房间码分享给三位好友。",
  "Your Online Table": "你的在线牌桌",
  "Your partner is": "你的搭档是",
  "the open seat opposite you": "对面的空位",
  ". Choose an open seat in the lobby to change teams.":
    "。可在大厅选择空位来更换队伍。",
  ". Seats stay fixed for this match.": "。比赛期间座位固定。",
  "Leave this table?": "离开这张牌桌？",
  "Your seat will become available.": "你的座位将空出，其他玩家可以加入。",
  "Leave & Practice": "离开并练习",
  "A Fresh Climb": "开启新一场",
  "Start a new practice match with both teams on level 2.":
    "开始新的练习赛，双方都从 2 开始。",
  "Deal a New Game": "开始新游戏",
  "Invite link copied. Send it to three friends.":
    "邀请链接已复制，分享给三位好友吧。",
  "Invite Your Friends": "邀请好友",
  "Copy this link:": "复制此链接：",
  "Room invite link": "房间邀请链接",
  "Room code:": "房间码：",
  "The Art of Playing Together": "掼蛋玩法与搭档配合",
  "The player opposite you is your partner. Play runs counterclockwise: you → right → partner → left. In AI Practice, Jade is your partner. Online 2v2 has two fixed teams; the host can fill open seats with AI players.":
    "对面的玩家是你的搭档。按逆时针顺序出牌：你 → 右手边 → 搭档 → 左手边。人机练习中，Jade 是你的搭档；在线 2 对 2 分为两支固定队伍，房主可以让电脑玩家填补空位。",
  "The Turn": "出牌顺序",
  "Select cards, then choose": "选好手牌后，点击",
  ". Beat the current combination with the same type, play a bomb, or pass. Three consecutive passes clear the table. The last player leads again; if they have finished, their partner leads.":
    "。可出同牌型的更大牌、出炸弹，或选择不出。连续三次不出后，本轮结束，由最后出牌者领出；若其已出完手牌，则由搭档接风领出。",
  "Seven Ordinary Combinations": "七种普通牌型",
  "Single / Pair / Triple": "单张 / 对子 / 三张",
  "1 / 2 / 3 cards of one rank": "同点数的 1 / 2 / 3 张牌",
  "Full House": "三带二",
  "A triple + a different-rank pair": "三张同点数牌 + 另一点数的对子",
  Straight: "顺子",
  "5 consecutive ranks": "五张点数连续的牌",
  Tube: "连对",
  "3 consecutive pairs": "三个连续的对子",
  Plate: "钢板",
  "2 consecutive triples": "两个连续的三张",
  "Singles, pairs, triples, full houses, and equal-sized rank bombs use level order: Big Joker > Small Joker > Level Rank > A … 2. Only two Small Jokers or two Big Jokers form a pair. A full house is ranked by its triple.":
    "单张、对子、三张、三带二及同张数的点数炸弹按级牌顺序比较：大王 > 小王 > 级牌 > A … 2。只有两张小王或两张大王能组成对子。三带二只比较三张的点数。",
  "Runs always use natural order. A can be low or high, never wrap: A2345 and 10JQKA are valid; QKA23 is not. Lowest tube: AA2233. Lowest plate: AAA222.":
    "顺子、连对和钢板始终按自然点数顺序排列。A 可作最小或最大，但不能绕接：A2345 和 10JQKA 合法，QKA23 不合法。最小连对是 AA2233，最小钢板是 AAA222。",
  "Wild Hearts": "红桃级牌（逢人配）",
  "Both heart cards of the Level Rank are wild. They can represent any card except a joker. A single wild or a pair of wilds stays at the Level Rank. When multiple declarations are possible, use the combination menu before playing. The declared substitutions appear on the table.":
    "两张红桃级牌可代替除大小王以外的任意牌。单独出一张或两张红桃级牌时，仍按级牌比较。存在多种组合方式时，请在出牌前通过牌型菜单选择声明；替代结果会显示在牌桌上。",
  "Bombs, from Low to High": "炸弹大小（从小到大）",
  "4 of a kind → 5 of a kind → 5-card straight flush → 6 → 7 → 8 → 9 → 10 of a kind → all four jokers. Higher bombs beat lower bombs. Within one size, compare ranks; straight flushes compare top cards, regardless of suit.":
    "四张炸弹 → 五张炸弹 → 五张同花顺 → 六张 → 七张 → 八张 → 九张 → 十张炸弹 → 天王炸。高等级炸弹可压低等级炸弹。同张数炸弹比较点数；同花顺比较最大牌点数，不比较花色。",
  "The Climb to Ace": "升级与打 A",
  "Only the winning team advances and becomes the Level Team. Finishing":
    "只有获胜队伍升级，并成为下一局打级方。名次为",
  ". Promotions stop at Ace. Win as the Level Team on Ace with 1–2 or 1–3 to win the match.":
    "。最高升到 A。打 A 的队伍以头游、二游或头游、三游获胜，即赢得整场比赛。",
  "A 1–4 result at Ace is a failed attempt. Three failed Ace attempts, even across separate visits to Ace, reset that team to 2. Losing at Ace when the opponent’s final play is entirely declared aces also resets the Level Team to 2. Challengers climb from their own level as usual and must become the Level Team before they can win the match.":
    "打 A 时，头游、末游算闯关失败。累计三次打 A 失败（不要求连续）则降回 2。打 A 的队伍输掉本局，且对方最后一手全部声明为 A 时，也降回 2。挑战方按自己的级数正常升级，必须先成为打级方，才有资格赢得整场比赛。",
  Tribute: "进贡与还贡",
  "After a 1–2 finish, both losers pay their highest non-wild cards. First place receives the higher one. Otherwise, only last place pays first place. Winners return a card of 10 or lower (any card if they hold none). Each person chooses their own return; AI players choose automatically.":
    "双上后，两位输家各进贡自己最大的非逢人配牌，头游收较大的贡牌。其他结果由末游向头游进贡。赢家还一张 10 或以下的牌（没有则可还任意一张）；真人自行选择还贡牌，电脑玩家自动选择。",
  "Both Big Jokers among the two paying losers cancel double tribute. For single tribute, the payer must hold both. The higher or sole tribute payer leads. Without tribute, the previous winner leads.":
    "双贡时，两位进贡者合计持有两张大王即可抗贡；单贡时，进贡者须独持两张大王才能抗贡。贡牌较大者或唯一进贡者先出；抗贡后，由上一局头游先出。",
  "Table Conventions": "本桌约定",
  "Keyboard Shortcuts": "键盘快捷键",
  "Enter plays your selection, H asks for a hint, P passes, and Esc clears your selection. You can turn off the H and P shortcuts in Settings. When a card has focus, the arrow keys, Home and End move between cards.":
    "Enter 出牌，H 查看提示，P 不出，Esc 清除选牌。可在设置中关闭 H 和 P 快捷键。焦点在某张牌上时，可用方向键、Home 和 End 在牌之间移动。",
  "Equal tribute cards are ordered counterclockwise from the previous winner; the first payer leads. The first hand’s opening player is random, equivalent to drawing the turned-up card. Shuffling and drawing are automatic. A hand ends as soon as one partnership is out.":
    "贡牌相同时，从上一局头游起按逆时针顺序确定进贡顺序，排在前面的进贡者先出。首局随机决定先出者，相当于抽到明牌。洗牌和摸牌自动完成；一队两人都出完手牌时，本局结束。",
  "AI Pace": "电脑出牌速度",
  Normal: "正常",
  "How long each AI player waits before moving. A new trick starts after a slightly longer pause.":
    "每位电脑玩家出牌前的等待时间。新一轮开始前会稍作停顿。",
  Relaxed: "悠闲",
  Quick: "快速",
  Learning: "学习",
  "AI players favor longer combinations, protect their partner’s lead, and conserve bombs. Every level sees only its own cards, the card counts, and the cards already played.":
    "电脑玩家会优先出较长的牌型、保护搭档的领出权并节省炸弹。每个难度都只能看到自己的手牌、公开的剩余牌数和已经出过的牌。",
  "Finish this hand first.": "请先完成本局。",
  "No tribute to return.": "当前无需还贡。",
  "You have no tribute to return.": "你无需还贡。",
  "Select one card from your hand.": "请从手牌中选择一张。",
  "It is not your turn.": "还没轮到你出牌。",
  "A card cannot be used twice.": "同一张牌不能重复使用。",
  "Choose cards from your hand.": "请选择自己的手牌。",
  "That combination cannot beat the table.": "该牌型无法压过当前出牌。",
  "Lead a combination; you cannot pass on an empty table.":
    "请领出一组牌，空桌时不能选择不出。",
  "Allow browser storage to keep your seat when reconnecting.":
    "请允许浏览器存储，以便重连时保留座位。",
  "Unable to reach the room.": "无法连接房间。",
  "Your previous action is still being confirmed.": "上一次操作仍在确认中。",
  "Use a name between 1 and 18 characters.": "昵称须为 1 至 18 个字符。",
  "Names ending in (AI) are saved for AI players. Choose another name.":
    "以 (AI) 结尾的昵称留给电脑玩家，请换一个昵称。",
  "This request must come from the game website.": "请从游戏网站发起操作。",
  "Online rooms are temporarily unavailable. Practice mode is still available.":
    "在线房间暂不可用，仍可进行人机练习。",
  "Room not found.": "未找到房间。",
  "Your seat could not be verified. Rejoin the room.":
    "无法验证座位，请重新加入房间。",
  "Send a JSON request.": "请求格式不正确。",
  "Request is too large.": "请求内容过大。",
  "Invalid request.": "无效请求。",
  "Method not allowed.": "不支持此操作。",
  "Choose Create Room to begin.": "请选择“创建房间”开始。",
  "Invalid room code.": "房间码无效。",
  "Too many new rooms from this connection. Wait a minute and try again.":
    "当前网络创建房间过于频繁，请稍等一分钟再试。",
  "That room code was just taken. Please create another room.":
    "此房间码刚被占用，请创建另一个房间。",
  "That room code was just taken. Please try again.":
    "此房间码刚被占用，请重试。",
  "This room has expired or does not exist. Check the code or create a new room.":
    "房间已失效或不存在，请核对房间码或创建新房间。",
  "This browser does not have a seat in that room.": "此浏览器尚未加入该房间。",
  "Missing action identifier.": "缺少操作标识，请重试。",
  "You have left this room.": "你已离开此房间。",
  "This match has already started. Ask the host for a new room.":
    "比赛已开始，请联系房主创建新房间。",
  "This room already has four players.": "房间已有四位玩家。",
  "That name is taken at this table. Choose another.":
    "此昵称已被使用，请换一个。",
  "The table changed. Your hand has been refreshed; try your action again.":
    "牌局已有变化，手牌已刷新，请重试。",
  "Seats are fixed once the match starts.": "比赛开始后不能换座。",
  "Choose an open seat.": "请选择空位。",
  Menu: "菜单",
  "Play with Friends": "和朋友一起玩",
  "Hand Review": "本局复盘",
  "Review This Hand": "复盘这一局",
  "After a practice hand, choose": "人机练习的一局结束后，点击",
  "to compare your turns with Expert and see which ones mattered most.":
    "，将你的每一手与专家对比，看看哪几手最关键。",
  "Replaying your turns against Expert…": "正在与专家对比你的每一手…",
  "Same as Expert": "与专家一致",
  "Better Than Expert": "优于专家",
  "Cost You Levels": "损失级数",
  "Your turns": "你的出牌",
  "Your Costliest Turn": "损失最大的一手",
  "Your Best Turn": "最精彩的一手",
  "You Played": "你的选择",
  "Expert Would Play": "专家的选择",
  "You and Expert Played": "你与专家的选择",
  "You had the lead.": "由你领出。",
  "Your Hand at That Moment": "当时的手牌",
  "You made the same choice as Expert.": "你与专家的选择相同。",
  "No single turn clearly cost you levels.": "没有哪一手明显损失级数。",
  "The match has already started.": "比赛已开始。",
  "Invalid ready status.": "准备状态无效。",
  "Only the host can start the match.": "只有房主可以开始比赛。",
  "All four players must be seated and ready.": "须四位玩家全部入座并准备。",
  "Start the match first.": "请先开始比赛。",
  "Select a legal combination.": "请选择合法牌型。",
  "Invalid declaration.": "牌型声明无效。",
  "Select a card to return.": "请选择一张还贡牌。",
  "The host deals the next hand.": "下一局由房主发牌。",
  "Finish the current hand first.": "请先完成当前牌局。",
  "Too Close to Call": "难分高下",
  "The replays did not separate these two choices.":
    "多次重打后，这两种选择分不出高下。",
  "At Ace, winning the match counts as 4 levels and a failed attempt as none.":
    "打 A 时，赢下比赛按 4 级计算，未能过 A 按 0 级计算。",
  "It empties your hand.": "这手可以出完所有牌。",
  "Only a bomb can beat this.": "只有炸弹才能压住。",
  "It is your smallest play that wins.": "这是能压住的最小一手。",
  "It clears a lot of cards at once.": "一次可以出掉很多牌。",
  "It clears low cards while you have the lead.": "趁你领出，先走小牌。",
  "Your partner is winning this trick.": "搭档正领先这一轮。",
  "Save your cards for a better moment.": "留着牌，等更好的时机。",
  "Tap Hint again for another option.": "再次点击提示可查看其他选择。",
  Combinations: "牌型",
  "To beat the cards on the table, play the same combination with a higher rank, or play a bomb.":
    "要压过桌上的牌，请出同牌型中更大的牌，或者出炸弹。",
  Triple: "三张",
  "Four Jokers": "天王炸",
  Bomb: "炸弹",
  "Any one card.": "任意一张牌。",
  "Two cards of one rank.": "两张点数相同的牌。",
  "Three cards of one rank.": "三张点数相同的牌。",
  "A triple and a pair.": "三张加一对。",
  "Five ranks in a row.": "五张点数相连的牌。",
  "Three pairs in a row.": "三个相连的对子。",
  "Two triples in a row.": "两个相连的三张。",
  "Four or more of one rank. It beats everything above, and more cards beat fewer.":
    "四张或更多点数相同的牌，可压以上所有牌型，张数多的更大。",
  "A straight in one suit. It beats bombs of up to five cards.":
    "同一花色的顺子，大于五张及以下的炸弹。",
  "All four jokers. Nothing beats it.": "四张王，最大的牌。",
  "See what beats this": "查看什么牌能压过它",
  "Two cards need to be a pair.": "两张牌需要是对子。",
  "Three cards need to share one rank.": "三张牌的点数需要相同。",
  "Four cards need to share one rank.": "四张牌的点数需要相同。",
  "Five cards can be a straight, a full house or a bomb.":
    "五张牌可以是顺子、三带二或炸弹。",
  "Six cards can be a tube, a plate or a bomb.":
    "六张牌可以是连对、钢板或炸弹。",
  "That many cards can only be a bomb.": "这么多张牌只能是炸弹。",
  "You need a bigger bomb.": "需要更大的炸弹。",
  "Table news": "牌桌动态",
  "Today’s Deal": "今日牌局",
  Us: "我方",
  Them: "对方",
  "Your team wins the hand.": "你们队赢得本局。",
  "Your opponents win the hand.": "对手赢得本局。",
  "Team A wins the hand.": "A 队赢得本局。",
  "Team B wins the hand.": "B 队赢得本局。",
  "You won the match!": "你们赢得了整场比赛！",
  "Your opponents won the match.": "对手赢得了整场比赛。",
  "Team A wins the match!": "A 队赢得整场比赛！",
  "Team B wins the match!": "B 队赢得整场比赛！",
  "Winning a hand at Ace wins it all.": "打 A 获胜，即赢得整场比赛。",
  "Everyone has left this table.": "所有玩家都已离开牌桌。",
  "You have the lead. Play any combination; low cards are a good start.":
    "由你领出，可出任意牌型，先走小牌通常不错。",
  "Empty your hand before the other pair does, and climb from level 2 to Ace.":
    "抢在对手之前出完手牌，从 2 一路打到 A。",
  "Play with an AI partner, or invite friends to an online table.":
    "与电脑搭档练习，或邀请好友联机。",
  "Your partner sits across the table and is played by AI.":
    "你的搭档坐在对面，由电脑担任。",
  "Join Your Friends’ Table": "加入好友的牌桌",
  "Tell the table your name and take a seat.": "填写你的名字，然后入座。",
  "You’re at the table.": "你已入座。",
  "Online tables are not available here.": "此页面不支持联机牌桌。",
  "Tip: drag across your cards to pick several at once.":
    "提示：在牌上拖动可一次选多张。",
  "An AI will take over your seat so the others can finish. You can sit down again later with the room code.":
    "电脑会接替你的座位，让其他人继续。之后可用房间号重新入座。",
  "The room expires after 24 hours without a game action. If you leave during a match, an AI plays on in your seat.":
    "房间在 24 小时无操作后过期。比赛中离开时，电脑会接替你的座位。",
  "This match has ended. Create another room.":
    "本场比赛已结束，请创建新房间。",
  "This match has ended.": "本场比赛已结束。",
  "Unknown action.": "未知操作。",
  "Another player acted at the same time. Refreshing the table; please try again.":
    "其他玩家同时进行了操作，正在刷新牌桌，请重试。",
  "The table could not be reached. Please retry; your seat is saved in this browser.":
    "无法连接牌桌，请重试。你的座位已保存在此浏览器。",
  "Failed to fetch": "网络连接失败，请重试。",
  "Load failed": "加载失败，请重试。",
  "The operation was aborted due to timeout": "连接超时，请重试。",
};

const combinations = {
  Single: "单张",
  Pair: "对子",
  Triple: "三张",
  "Full house": "三带二",
  Straight: "顺子",
  Tube: "连对",
  Plate: "钢板",
  "Straight flush": "同花顺",
  "Four-joker bomb": "天王炸",
};
export function combo(text) {
  return text
    .replace(
      /^(Single|Pair|Triple|Full house|Straight flush|Straight|Tube|Plate|Four-joker bomb|\d+-card bomb)/i,
      (s) =>
        combinations[
          Object.keys(combinations).find(
            (k) => k.toLowerCase() === s.toLowerCase(),
          )
        ] || s.replace(/(\d+)-card bomb/i, "$1 张炸弹"),
    )
    .replace(/Small Joker/g, "小王")
    .replace(/Big Joker/g, "大王")
    .replace(/ Pair$/, " 对子");
}
const ordinal = (s) =>
  ({ "1st": "头游", "2nd": "二游", "3rd": "三游", "4th": "末游" })[s] || s;
// Players keep their own names; only "You" is a word.
const nameOf = (who) => (who === "You" ? "你" : who);
// A chosen team name can match a word the game uses, so only its own are read.
const usualTeam = (name) =>
  /^(Your Team|Opponents|Team [AB])$/.test(name) ? messages[name] : name;
const whom = (who) => (who === "you" ? "你" : who);
const patterns = [
  [/^Interact with (.+)$/, (_, who) => `与${who}互动`],
  [
    /^(.+) sent flowers to (.+)\.$/,
    (_, from, to) => `${nameOf(from)}送花给${whom(to)}。`,
  ],
  [
    /^(.+) gave (.+) a thumbs up\.$/,
    (_, from, to) => `${nameOf(from)}给${whom(to)}点赞。`,
  ],
  [
    /^(.+) poured tea for (.+)\.$/,
    (_, from, to) => `${nameOf(from)}给${whom(to)}倒茶。`,
  ],
  [
    /^(.+) threw (an egg|a tomato) at (.+)\.$/,
    (_, from, thing, to) =>
      `${nameOf(from)}向${whom(to)}扔了${thing === "an egg" ? "鸡蛋" : "番茄"}。`,
  ],
  [
    /^(.+) splashed water on (.+)\.$/,
    (_, from, to) => `${nameOf(from)}向${whom(to)}泼水。`,
  ],
  [
    /^You have won (\d+) of (\d+) practice matches\.$/,
    (_, won, played) => `你已赢下 ${played} 场练习赛中的 ${won} 场。`,
  ],
  [
    /^(.+) played the last cards of the hand\.$/,
    (_, name) => `${name === "You" ? "你" : name} 打出了本局最后一手牌。`,
  ],
  [
    /^(.+) played (.+)\.$/,
    (_, who, move) => `${nameOf(who)}出 ${combo(move)}。`,
  ],
  [
    /^(.+) has (\d+) cards? left\.$/,
    (_, who, n) => `${nameOf(who)}还剩 ${n} 张牌。`,
  ],
  [/^(.+) passed\.$/, (_, who) => `${nameOf(who)}不出。`],
  [
    /^(.+) takes over from (.+)\.$/,
    (_, now, before) => `${now} 接替 ${before} 继续比赛。`,
  ],
  [
    /^Play a higher (.+) or a bomb, or pass\.$/,
    (_, type) => `请出更大的${combo(type)}或炸弹，也可以不出。`,
  ],
  [
    /^You need a (higher )?(.+) or a bomb\.$/,
    (_, higher, type) => `需要${higher ? "更大的" : ""}${combo(type)}或炸弹。`,
  ],
  [/^That makes (\d+) days in a row\.$/, (_, n) => `已连续 ${n} 天完成。`],
  [/^Hand (\d+)$/, (_, n) => `第 ${n} 局`],
  [/^Playing Level (.+)$/, (_, r) => `当前级数 ${r}`],
  [/^(.+)♥ is wild$/, (_, r) => `${r}♥ 为逢人配`],
  [
    /^(\d+) cards?( · Away| · Passed| · AI)?$/,
    (_, n, s) =>
      `${n} 张${s === " · AI" ? " · 电脑" : s === " · Away" ? " · 离线" : s ? " · 不出" : ""}`,
  ],
  [/^(1st|2nd|3rd|4th) place$/, (_, p) => `${ordinal(p)}`],
  [
    /^1\. (.+) · 2\. (.+) · 3\. (.+) · 4\. (.+)$/,
    (_, ...names) =>
      names
        .slice(0, 4)
        .map(
          (name, i) =>
            `${ordinal(["1st", "2nd", "3rd", "4th"][i])} ${name === "You" ? "你" : name}`,
        )
        .join(" · "),
  ],
  [
    /^(.+): (\d+) left$/,
    (_, name, n) => `${messages[name] || name}：剩 ${n} 张`,
  ],
  [
    /^You finished (1st|2nd|3rd|4th), your partner (1st|2nd|3rd|4th)\.$/,
    (_, you, partner) => `你是${ordinal(you)}，对家是${ordinal(partner)}。`,
  ],
  [/^Your team went up (\d+) levels?\.$/, (_, n) => `你们队升了 ${n} 级。`],
  [/^The opponents went up (\d+) levels?\.$/, (_, n) => `对手升了 ${n} 级。`],
  [/^Play (\d+) cards?$/, (_, n) => `出 ${n} 张牌`],
  [/^(\d+) selected$/, (_, n) => `已选 ${n} 张`],
  [/^Room ([A-Z2-9]{8}) · Connected$/, (_, code) => `房间 ${code} · 已连接`],
  [/^(\d)\/4 players$/, (_, n) => `${n}/4 位玩家`],
  [/^· You$/, () => "· 你"],
  [
    /^AI · (Beginner|Medium|Hard|Expert)$/,
    (_, l) =>
      `电脑 · ${{ Beginner: "入门", Medium: "中等", Hard: "困难", Expert: "专家" }[l]}`,
  ],
  [/^Room$/, () => "房间"],
  [/^· You are on$/, () => "· 你的队伍是"],
  [
    /^1st & (2nd|3rd|4th): \+(\d)$/,
    (_, p, n) => `头游、${ordinal(p)}：升 ${n} 级`,
  ],
  [
    /^1st & (2nd|3rd|4th) · Now on (.+)$/,
    (_, p, r) => `头游、${ordinal(p)} · 当前打 ${r}`,
  ],
  [
    /^A (double-up|1–\d) finish\. (Match complete\.|Winning promotion: \+(\d)\.)$/,
    (_, p, tail, n) =>
      `${p === "double-up" ? "双上" : p}获胜。${n ? `赢家升 ${n} 级。` : "比赛结束。"}`,
  ],
  [
    /^You matched Expert on (\d+) of (\d+) turns\.$/,
    (_, agreed, n) => `${n} 手中有 ${agreed} 手与专家一致。`,
  ],
  [
    /^Turn (\d+): (.+)$/,
    (_, n, verdict) => `第 ${n} 手：${messages[verdict] || verdict}`,
  ],
  [
    /^Your choice was worth about (.+) levels more than Expert’s, give or take (.+)\.$/,
    (_, n, m) => `你的选择平均比专家多得约 ${n} 级，误差约 ${m} 级。`,
  ],
  [
    /^Expert’s choice was worth about (.+) levels more, give or take (.+)\.$/,
    (_, n, m) => `专家的选择平均多得约 ${n} 级，误差约 ${m} 级。`,
  ],
  [
    /^Averaged over (\d+) replays\. Hard AI plays every seat from here, and the cards you could not place are dealt at random each time\.$/,
    (_, n) =>
      `重打 ${n} 次的平均结果。之后各家均由困难电脑出牌，你无法确定的牌每次随机分配。`,
  ],
  [/^Return one card to (.+)\.$/, (_, name) => `向 ${name} 还一张牌。`],
  [/^(.+) PLAYED$/, (_, name) => `${name === "You" ? "你" : name} 出牌`],
  [/^Declared: (.+)$/, (_, s) => `声明：${s}`],
  [
    /^(\d) of 3 passes · (Your partner has the table\.|Beat this combination or pass\.)$/,
    (_, n, s) =>
      `已连续 ${n}/3 次不出 · ${s.startsWith("Your") ? "搭档当前领先。" : "请压牌或选择不出。"}`,
  ],
  [/^(.+) has the lead\.$/, (_, name) => `由 ${name} 领出。`],
  [
    /^Level Team: (.+) · Level (.+)$/,
    (_, team, r) => `${usualTeam(team)}打级 · 打 ${r}`,
  ],
  [/^Watching (.+)’s Hand$/, (_, name) => `正在看 ${name} 的牌`],
  [/^(.+)’s Hand$/, (_, name) => `${name} 的手牌`],
  [
    /^Icon for (.+)$/,
    (_, name) => `${name === "Open Seat" ? "空位" : name} 的图标`,
  ],
  [
    /^(.+) · Taken by (.+)$/,
    (_, icon, name) => `${messages[icon]} · ${name} 已选用`,
  ],
  [
    /^(.+) wins the (hand\.|match!)$/,
    (_, team, prize) =>
      `${team} 赢得${prize === "hand." ? "本局。" : "整场比赛！"}`,
  ],
  [
    /^Your turn\. Beat the (.+) or pass\.$/,
    (_, type) => `轮到你，请压过${combo(type)}或选择不出。`,
  ],
  [
    /^(.+) (is up\.|is thinking…)$/,
    (_, name, state) =>
      `${name}${state === "is up." ? " 出牌。" : " 正在思考…"}`,
  ],
  [/^Tutorial · (\d+) of (\d+)$/, (_, a, b) => `新手教程 · ${a}/${b}`],
  [
    /^Auto-Group made (\d+) groups?\. Wild cards, pairs and singles stay loose\.$/,
    (_, n) => `一键理牌：已组成 ${n} 组。逢人配、对子和单张保持散放。`,
  ],
  [
    /^(Bomb|Straight Flush) (\d+) of (\d+): (.+?)( [♠♥♣♦])?\. Tap again for the next one\.$/,
    (_, kind, i, n, move, suit = "") =>
      `${kind === "Bomb" ? "炸弹" : "同花顺"} ${i}/${n}：${combo(move)}${suit}。再次点击查看下一个。`,
  ],
  [
    /^Hint: (.+?)\. (.+)$/,
    (_, move, reason) =>
      `提示：${messages[move] || combo(move)}。${messages[reason] || reason}`,
  ],
  [
    /^Playing (.+)\. (.+)♥ is wild\.$/,
    (_, r, w) => `本局打 ${r}，${w}♥ 为逢人配。`,
  ],
  [/^(.+) plays (.+)\.$/, (_, name, move) => `${name} 出 ${combo(move)}。`],
  [
    /^(.+) finishes (1st|2nd|3rd|4th)\.$/,
    (_, name, p) => `${name} 获得${ordinal(p)}名。`,
  ],
  [/^(.+) leads the next trick\.$/, (_, name) => `${name} 领出下一轮。`],
  [
    /^(.+) (pays|returns) ((?:Big Joker|Small Joker|[2-9AJQK]|10)[♥♦♣♠★]*) to (.+)\.$/,
    (_, from, verb, card, to) =>
      `${from} 向 ${to} ${verb === "pays" ? "进贡" : "还贡"} ${combo(card)}。`,
  ],
  [
    /^(Your team|Opponents|Team A|Team B) wins 1–([234])(?: and wins the game!|\. Now level (.+)\.)$/,
    (_, team, p, r) =>
      `${messages[team]}以 1–${p} 获胜${r ? `，升至 ${r}。` : "，赢得整场比赛！"}`,
  ],
  [
    /^(?:Small Joker|Big Joker|[2-9AJQK]|10) [♥♦♣♠★]*(?:, wild)?$/,
    (s) => combo(s).replace(", wild", "，逢人配"),
  ],
  [
    /^(\d+) wins? in (\d+) match(?:es)? played$/,
    (_, w, m) => `练习战绩：${m} 局中 ${w} 胜`,
  ],
  [/^Current win streak: (\d+)$/, (_, n) => `当前连胜：${n} 局`],
];
export function translate(text, language = "zh-CN") {
  if (language !== "zh-CN" || !text.trim()) return text;
  const trimmed = text.trim();
  // Formatted HTML can wrap a sentence across lines; look it up single-spaced.
  const source = trimmed.replace(/\s+/g, " ");
  let result = messages[source];
  if (result === undefined) {
    const history = source.match(/^Hand (\d+) · (.*)$/s);
    if (history)
      result = `第 ${history[1]} 局 · ${translate(history[2], language)}`;
    else if (
      /^(Single|Pair|Triple|Full house|Straight flush|Straight|Tube|Plate|Four-joker bomb|\d+-card bomb)(?: ·|$)/i.test(
        source,
      )
    )
      result = combo(source);
    else
      for (const [pattern, format] of patterns) {
        const match = source.match(pattern);
        if (match) {
          result = format(...match);
          break;
        }
      }
  }
  return result === undefined ? text : text.replace(trimmed, () => result);
}

const TRANSLATED_ATTRIBUTES = [
  "placeholder",
  "aria-label",
  "aria-description",
  "title",
];
// What the page and the language button say while each language is showing.
const LANGUAGE_LABELS = {
  en: {
    documentTitle: "Guandan: The Partnership Table",
    toggleText: "中文",
    toggleLang: "zh-CN",
    toggleAriaLabel: "Switch to Chinese",
    toggleTitle: "Language: English → 中文",
  },
  "zh-CN": {
    documentTitle: "掼蛋：四人同桌，搭档同行",
    toggleText: "English",
    toggleLang: "en",
    toggleAriaLabel: "切换为英文",
    toggleTitle: "语言：中文 → English",
  },
};

// A player's own choice always wins. Until they make one, a link ending in
// ?lang=zh opens the game in Chinese.
export function openingLanguage(saved, search = "") {
  if (saved === "zh-CN" || saved === "en") return saved;
  const linked = new URLSearchParams(search).get("lang") ?? "";
  return linked.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

export function installLanguageToggle(doc = document, storage) {
  const key = "guandan-language";
  let saved = null;
  try {
    storage ??= globalThis.localStorage;
    saved = storage.getItem(key);
  } catch {
    /* Session-only preference if browser storage is blocked. */
  }
  let language = openingLanguage(saved, doc.location?.search);
  const originals = new WeakMap(),
    attributeOriginals = new WeakMap();
  const excluded = (el) =>
    el.closest('[translate="no"], script, style, [data-language-toggle]');
  // The original text behind a node or attribute, unless the page has
  // replaced it since we last translated it.
  const sourceOf = (current, record) =>
    record && record.output === current ? record.source : current;
  function localizeTextNodes() {
    const walker = doc.createTreeWalker(doc.body, 4);
    let node;
    while ((node = walker.nextNode())) {
      if (excluded(node.parentElement)) continue;
      const source = sourceOf(node.data, originals.get(node));
      const output = translate(source, language);
      originals.set(node, { source, output });
      if (node.data !== output) node.data = output;
    }
  }
  function localizeAttribute(el, attribute, records) {
    if (!el.hasAttribute(attribute)) return;
    const value = el.getAttribute(attribute),
      source = sourceOf(value, records[attribute]),
      output = translate(source, language);
    records[attribute] = { source, output };
    if (value !== output) el.setAttribute(attribute, output);
  }
  function localizeAttributes() {
    for (const el of doc.body.querySelectorAll(
      "[placeholder],[aria-label],[title]",
    )) {
      if (excluded(el)) continue;
      const records = attributeOriginals.get(el) || {};
      for (const attribute of TRANSLATED_ATTRIBUTES)
        localizeAttribute(el, attribute, records);
      attributeOriginals.set(el, records);
    }
  }
  function updateLanguageControls() {
    const labels = LANGUAGE_LABELS[language];
    doc.documentElement.lang = language;
    doc.title = labels.documentTitle;
    for (const button of doc.querySelectorAll("[data-language-toggle]")) {
      button.textContent = labels.toggleText;
      button.lang = labels.toggleLang;
      button.setAttribute("aria-label", labels.toggleAriaLabel);
      button.title = labels.toggleTitle;
    }
  }
  function localize() {
    observer.disconnect();
    localizeTextNodes();
    localizeAttributes();
    updateLanguageControls();
    observer.observe(doc.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATED_ATTRIBUTES,
    });
  }
  const observer = new MutationObserver(localize);
  doc.addEventListener("click", (event) => {
    if (!event.target.closest("[data-language-toggle]")) return;
    language = language === "en" ? "zh-CN" : "en";
    try {
      storage.setItem(key, language);
    } catch {}
    localize();
  });
  localize();
  return {
    get language() {
      return language;
    },
    refresh: localize,
  };
}
