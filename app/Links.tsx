export const pages = {
 about:'About us', contact:'Contact us', privacy:'Privacy policy', terms:'Terms and conditions',
 refunds:'Cancellations and refunds', delivery:'Digital course delivery'
}
export function InfoLinks({current}:{current?:string}){
 return <div className="info-links">{Object.entries(pages).map(([path,title])=>
  <a key={path} href={'/'+path} aria-current={current===path?'page':undefined}>{title}</a>)}</div>
}
export function Footer(){
 return <footer><div className="wrap site-end"><div><a href="/">AI Career Wagon</a><div className="info-links"><a href="/#courses">Courses</a><a href="/learn">My learning</a><a href="/purchases">Purchase history</a></div></div><InfoLinks/></div></footer>
}
export function PageHeader(){
 return <header className="wrap"><a className="logo" href="/"><b>◈</b> AI Career Wagon</a><a href="/learn">My learning →</a></header>
}
