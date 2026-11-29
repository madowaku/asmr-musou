export function language(){
 const query=new URLSearchParams(location.search).get('lang')
 if(query==='en'||query==='ja')return query
 try{return localStorage.getItem('crunch-flow-language')==='en'?'en':'ja'}catch{return 'ja'}
}
