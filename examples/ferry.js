import {createGame} from '../src/engine.js';

export const ferry = createGame({
  id: 'ferry-v1', days: 7, player: 'you', owner: 'lu',
  cast: [
    {id:'you', name:'你', skill:48, potential:78, stance:'feint'},
    {id:'lu', name:'卢半篙', skill:57, potential:63, stance:'strike'},
    {id:'qi', name:'戚小鹭', skill:49, potential:72, stance:'guard'},
    {id:'shi', name:'石六', skill:54, potential:66, stance:'feint'}
  ]
});

export const prologue = '涨水第七夜，持铜牌者定渡价。你答应过河西的挑夫，空担回家不收钱。夺下铜牌，或与最后的持牌人结下四十点交情。';
export const endings = {
  holder: '你把铜牌钉在舱门上，背面刻了四个字。空担免钱。',
  ally: '掌船人抬手拦住你。正要争辩，他却说，空担免钱，这趟我请。',
  lost: '船开了。有人解下草鞋，挽了裤腿，沿着河岸绕远路回家。'
};
export const forms = {strike:'刚', guard:'守', feint:'巧'};
export function describe(event, state) {
  const name = id => state.cast.find(a => a.id === id).name;
  switch (event.type) {
    case 'rest': return name(event.actor) + '在篷下歇了一宿。';
    case 'help': return '替' + name(event.target) + '扛包，交情 +20。';
    case 'train': return name(event.actor) + (event.mentor ? '向' + name(event.mentor) + '讨教' : '练功') + '，功力 +' + event.gain + '。';
    case 'duel': return name(event.actor) + '对' + name(event.target) + '出' + forms[event.stance] +
      '招（' + event.attack + ' 比 ' + event.defense + '），' + name(event.winner) + '胜。';
    case 'transfer': return '铜牌易手，归' + name(event.to) + '。';
  }
}
