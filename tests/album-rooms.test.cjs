// node tests/album-rooms.test.cjs — 가족 방 펼침메뉴: 방·영상·사진 나누기, 가족 주소 읽기, 저장소에 영상이 없는지
const assert = require('assert');
const fs = require('fs');
const R = require('../js/album-rooms.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const data = {
  rooms: [{ id: 'all', name: '모두' }, { id: 'a', name: 'A방', sections: [{ id: 'video', name: '영상' }, { id: 'photo', name: '사진' }] }],
  videos: [{ id: 'v1', room: 'a', title: '<예시>', date: '2026-01-01', seconds: 60, src: 'k/1.mp4', poster: 'k/1.jpg' }, { id: 'v2', room: 'a', title: '둘', date: '2026-02-01', seconds: 5, src: 'k/2.mp4', poster: 'k/2.jpg' }]
};
const photos = [{ id: 1 }, { id: 2, room: 'a' }, { id: 3, room: '없는방' }, { id: 4, room: 'a', sample: true }];
ok(R.photosIn(data, photos, 'all').map((p) => p.id).join() === '1,3', '방을 정하지 않은 사진은 첫 방');
ok(R.photosIn(data, photos, 'a').map((p) => p.id).join() === '2', '정한 방에만, 예시 사진은 빼고');
ok(R.videosIn(data, 'a').map((v) => v.id).join() === 'v2,v1' && !R.videosIn(data, 'all').length, '영상은 최근 것부터');
const m = R.menuHtml(data, photos, { room: 'a', sec: 'video' });
ok(/<details data-room-fold="a" open>/.test(m) && /data-room="a" data-sec="video" class="on"/.test(m) && /data-room="a" data-sec="photo">/.test(m), '칸 있는 방은 펼쳐지고 고른 칸 표시');
ok(!/ open/.test(R.menuHtml(data, photos, null)), '고르지 않은 방은 접힘');
const v = R.videoHtml(data.videos[0], 'https://x/');
ok(/src="https:\/\/x\/k\/1\.mp4"/.test(v) && /1:00/.test(v) && !/<예시>/.test(v), '영상 주소·길이·제목 안전하게');
const key = '0123456789abcdef'.repeat(2);
ok(R.keyFrom('#family=' + key) === key && R.keyFrom(' https://e.x/rooms/album.html#family=' + key + ' ') === key && R.keyFrom(key) === key, '가족 주소 읽기');
ok(!R.keyFrom('#family=../x') && !R.keyFrom('') && !R.keyFrom(key + 'a'), '이상한 주소는 거절');

// 영상과 가족 주소의 열쇠는 공개 저장소에 두지 않음
const files = fs.readdirSync('.', { recursive: true }).map(String).filter((p) => !/^\.git[\\/]|node_modules/.test(p));
ok(!files.some((p) => /\.(mp4|mov|webm|m4v)$/i.test(p)), '저장소에 영상 파일 없음');
ok(!files.filter((p) => /\.(js|html|json|md|sql|cjs)$/.test(p)).some((p) => /family=[0-9a-f]{32}|onieum-family\/[0-9a-f]{32}/.test(fs.readFileSync(p, 'utf8'))), '저장소에 가족 주소 없음');
console.log('album rooms tests passed:', n);
