// めくって！えひめ：愛媛の名所・食べ物のカード（2026-12-28 作成）
// type: player＝ふつうのカード（cat: spot 名所／food 食べ物）、crew＝かんきつカード（そろえると得点アップ）、staff（s1）＝松山城（そろえると残りが 2 秒見える）
// photoDraft: true は仮の画像。県や市の観光素材の利用許可が出たら、assets/cards/<id>.jpg を差し替えて photoDraft を外す
window.MEMBERS = [
  {"id": "sp1", "type": "player", "cat": "spot", "name": "道後温泉本館", "kana": "どうごおんせんほんかん", "place": "松山市", "role": null, "photo": "assets/cards/sp1.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "s1", "type": "staff", "cat": "spot", "name": "松山城", "kana": "まつやまじょう", "place": "松山市", "role": "見晴らしカード", "photo": "assets/cards/s1.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp2", "type": "player", "cat": "spot", "name": "しまなみ海道", "kana": "しまなみかいどう", "place": "今治市", "role": null, "photo": "assets/cards/sp2.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp3", "type": "player", "cat": "spot", "name": "石鎚山", "kana": "いしづちさん", "place": "西条市・久万高原町", "role": null, "photo": "assets/cards/sp3.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp4", "type": "player", "cat": "spot", "name": "下灘駅", "kana": "しもなだえき", "place": "伊予市", "role": null, "photo": "assets/cards/sp4.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp5", "type": "player", "cat": "spot", "name": "大洲城", "kana": "おおずじょう", "place": "大洲市", "role": null, "photo": "assets/cards/sp5.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp6", "type": "player", "cat": "spot", "name": "内子の町並み", "kana": "うちこのまちなみ", "place": "内子町", "role": null, "photo": "assets/cards/sp6.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp7", "type": "player", "cat": "spot", "name": "別子銅山", "kana": "べっしどうざん", "place": "新居浜市", "role": null, "photo": "assets/cards/sp7.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp8", "type": "player", "cat": "spot", "name": "宇和島城", "kana": "うわじまじょう", "place": "宇和島市", "role": null, "photo": "assets/cards/sp8.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp9", "type": "player", "cat": "spot", "name": "今治城", "kana": "いまばりじょう", "place": "今治市", "role": null, "photo": "assets/cards/sp9.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "sp10", "type": "player", "cat": "spot", "name": "四国カルスト", "kana": "しこくかるすと", "place": "久万高原町・西予市", "role": null, "photo": "assets/cards/sp10.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd1", "type": "player", "cat": "food", "name": "鯛めし", "kana": "たいめし", "place": "宇和島市・松山市ほか", "role": null, "photo": "assets/cards/fd1.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd2", "type": "player", "cat": "food", "name": "じゃこ天", "kana": "じゃこてん", "place": "宇和島市・八幡浜市ほか", "role": null, "photo": "assets/cards/fd2.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd3", "type": "player", "cat": "food", "name": "今治焼き鳥", "kana": "いまばりやきとり", "place": "今治市", "role": null, "photo": "assets/cards/fd3.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd4", "type": "player", "cat": "food", "name": "焼豚玉子飯", "kana": "やきぶたたまごめし", "place": "今治市", "role": null, "photo": "assets/cards/fd4.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd5", "type": "player", "cat": "food", "name": "坊っちゃん団子", "kana": "ぼっちゃんだんご", "place": "松山市", "role": null, "photo": "assets/cards/fd5.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd6", "type": "player", "cat": "food", "name": "タルト", "kana": "たると", "place": "松山市", "role": null, "photo": "assets/cards/fd6.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd7", "type": "player", "cat": "food", "name": "鍋焼きうどん", "kana": "なべやきうどん", "place": "松山市", "role": null, "photo": "assets/cards/fd7.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd8", "type": "player", "cat": "food", "name": "八幡浜ちゃんぽん", "kana": "やわたはまちゃんぽん", "place": "八幡浜市", "role": null, "photo": "assets/cards/fd8.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd9", "type": "player", "cat": "food", "name": "いもたき", "kana": "いもたき", "place": "大洲市ほか", "role": null, "photo": "assets/cards/fd9.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "fd10", "type": "player", "cat": "food", "name": "三津浜焼き", "kana": "みつはまやき", "place": "松山市", "role": null, "photo": "assets/cards/fd10.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "c1", "type": "crew", "cat": "food", "name": "温州みかん", "kana": "うんしゅうみかん", "place": "県内各地", "role": null, "photo": "assets/cards/c1.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "c2", "type": "crew", "cat": "food", "name": "いよかん", "kana": "いよかん", "place": "県内各地", "role": null, "photo": "assets/cards/c2.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true},
  {"id": "c3", "type": "crew", "cat": "food", "name": "みかんジュース", "kana": "みかんじゅーす", "place": "県内各地", "role": null, "photo": "assets/cards/c3.jpg", "face": {"x": 0.5, "y": 0.5, "scale": 1}, "photoDraft": true, "inGame": true}
];
window.CREW_TEAM_NAME = "かんきつ";
