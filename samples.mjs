// Historical points before the last two Group B games, July 2023.
export const group={
  teams:['Australia','Canada','Nigeria','Ireland'],points:[3,4,4,0],
  games:[[0,1],[3,2]],target:0,slots:2,locks:[-1,-1]
}
// Fictional club fixtures for exploring interactions.
export const club={
  teams:['Harbour','Rovers','Vale','City','North','Union'],points:[12,14,11,13,9,8],
  games:[[0,2],[1,3],[4,5],[0,3],[2,4],[5,1],[0,4],[3,5],[2,1],[0,5],[1,4],[3,2]],
  target:0,slots:3,locks:Array(12).fill(-1)
}
export const derby={
  teams:['East','West'],points:[0,0],games:Array.from({length:30},()=>[0,1]),target:0,slots:1,locks:Array(30).fill(-1)
}
// Reconstructed at the end of 16 April 2024, after 25 games per side.
// Numbering is by final table position. No scores or tie rules are modelled.
export const melbourne={
  teams:['Central Coast','Wellington','Melbourne Victory','Sydney FC','Macarthur','Melbourne City',
    'WS Wanderers','Adelaide','Brisbane','Newcastle','Western United','Perth'],
  points:[49,49,41,38,38,33,34,29,29,27,23,22],
  games:[[9,1],[6,5],[2,8],[4,3],[11,10],[8,7],[9,0],[1,4],[2,6],[3,11],[5,10],[0,7]],
  target:5,slots:6,locks:Array(12).fill(-1)
}
// Same-date order is for replay, not necessarily final-whistle order.
export const played=[1,2,1,0,2,2,2,0,2,0,0,0]
export const dates=['04-19','04-20','04-20','04-20','04-21','04-26','04-27','04-27','04-27','04-28','04-28','05-01']
