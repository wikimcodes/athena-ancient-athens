// A presenter can rehearse or restart the demo without touching a visitor's save.
export const demo=window.athenaDemo===true||new URLSearchParams(location.search).get('demo')==='1'
function storage(){
 if(!demo)try{
  const store=window.localStorage
  store.setItem('athena.storageCheck','1')
  store.removeItem('athena.storageCheck')
  return store
 }catch{/* A private or restricted browser can still run the game. */}
 return Object.create(null)
}
export const state=storage()
