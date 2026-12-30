// 홈 화면에서 열어도 항상 서버로 접속한다. 페이지 요청 자체가 실패하면 재연결 안내만 보여 준다.
// Gameplay and player data always require a live server.
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.mode==='navigate' && request.method==='GET'){
  event.respondWith(fetch(request).catch(()=>new Response(
   '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>새잎 원정대</title><body style="background:#427659;color:white;text-align:center;padding:12vh 2rem"><h2>새잎 원정대</h2>인터넷 연결을 확인해 주세요.<p><a style="color:#ffdf86" href="/">다시 연결</a></p></body></html>',
   {headers:{'Content-Type':'text/html; charset=utf-8'}})))
 }
})
