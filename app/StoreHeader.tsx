import AccountMenu from './AccountMenu'
export default function StoreHeader(){
 return <header className="wrap shop-header"><a className="logo" href="/"><svg viewBox="0 0 44 42" aria-hidden="true"><path d="M1 37 18 5Q22-2 26 5L43 37H32L22 17 12 37Z" fill="#6738ef"/><path d="M22 23 24 29 30 31 24 33 22 39 20 33 14 31 20 29Z" fill="#9565ff"/></svg>AI Career Wagon</a>
 <nav><a href="/#courses">Courses</a><a href="/#how">How it works</a><a href="/about">About</a><a href="/contact">Contact</a></nav>
 <AccountMenu/></header>
}
