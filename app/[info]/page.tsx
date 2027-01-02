import {notFound} from 'next/navigation'
import Contact from '../Contact'
import {Footer,InfoLinks,PageHeader,pages} from '../Links'

const copy:Record<keyof typeof pages,string[][]>={
 about:[
 ['Learn AI by building something useful','AI Career Wagon offers self-paced online courses in applied AI, machine learning and Python. Choose a project, follow the lessons and practise with your own examples.'],
 ['From a question to a working project','For example, in Chat with Your Documents you explore how to find relevant passages in a document and use them to answer a question. Review the course outline to see what you’ll build before you enroll.'],
 ['Track your progress','My learning saves your place. Where a course includes assessments, you can take quizzes, submit work and review feedback. Finish the lessons and required assessments to earn a course completion certificate.']
 ],
 contact:[
 ['How can we help?','For course guidance, sign-in problems, billing, refund requests or privacy questions, tell us which course or account you need help with.'],
 ['If you paid but cannot start','Sign in with the email used at checkout. Check My learning and Purchase history first. If you were debited, check payment status before trying again.'],
 ['What to include','Include the course title, payment date and order reference if available. Never send passwords, verification codes, card numbers or bank details.']
 ],
 privacy:[
 ['Support messages','When you contact us, we store the email and message you provide so administrators can respond. We use a coded network identifier to limit repeated submissions.'],
 ['Account and learning data','We use your email to verify your account and help you sign in. We store enrollments, lesson progress, playback position, quiz responses, assignments, grades and feedback to deliver courses. A certificate can display your saved name or verified email.'],
 ['Purchases','Razorpay handles payment details at checkout. We keep order and payment references, course, amount and confirmation time to verify access, show purchase records and investigate billing issues.'],
 ['Who processes information','Vercel hosts the site. Supabase handles authentication and database storage. Gmail delivers account emails and Bunny Stream delivers video. Providers may process technical information such as your IP address and browser details. Administrators can access records needed for teaching, grading and support.'],
 ['Your browser and your choices','The site stores session information in your browser to keep you signed in. Sign out on shared devices. Downloaded invoices and certificates can contain personal information. Share them carefully.'],
 ['Retention and requests','We keep information for account access, learning records, support and transaction recordkeeping. Contact us to request access, correction or deletion. Some transaction records may need to be retained after account closure.']
 ],
 terms:[
 ['Your account','Use an email you control and keep your sign-in details private. Course access is for the enrolled learner. Do not share logins, redistribute lesson materials or interfere with access controls.'],
 ['Choosing a course','Read the outline, prerequisites, price and availability before paying. Sample and coming-soon listings are previews. Where checkout is available, the displayed fee is a one-time payment in Indian rupees for the selected course.'],
 ['Learning and assessment','Submit your own work and use only material you have permission to share. Avoid including confidential data in assignments. Instructors may review submissions and request revisions.'],
 ['Completion','Certificates record course completion. They do not confer a degree, professional licence or guarantee of employment. Contact support about grading, access or billing concerns.']
 ],
 refunds:[
 ['Before payment','You can close checkout before completing payment. Course purchases are one-time payments with no subscription renewal to cancel. Closing a window after payment does not reverse the charge.'],
 ['Duplicate charge or missing access','If you were debited twice or cannot open a paid course, check your purchase history and contact support with the transaction references. Avoid paying again while a payment is being checked.'],
 ['Request a review','Send the course title, purchase date, order reference and reason for your request through Contact us. Ask for a review of your payment and look for a reply by email. Sending a request does not automatically cancel access or issue a refund.'],
 ['Tracking a refund','If a refund is approved, keep the confirmation and check your original payment account. Processing time can vary by payment provider. The original purchase record shows the payment at capture and may remain visible after a refund.']
 ],
 delivery:[
 ['Online access only','Courses are delivered online through your AI Career Wagon account. There is no physical shipment, shipping fee or tracking number. You need an internet connection and a browser that supports video playback.'],
 ['After checkout','Once payment is verified, the course unlocks automatically for the account used at checkout. Sign in, open My learning and select Start course. Return there to resume your lessons.'],
 ['If access is delayed','Payment confirmation can take time. Open the course and select Check payment status when available. If your account was charged and access is still missing, contact us with the order reference before making a second payment.']
 ]
}
type Props={params:Promise<{info:string}>}
export const dynamicParams=false
export function generateStaticParams(){return Object.keys(pages).map(info=>({info}))}
async function key({params}:Props){
 const {info}=await params
 if(!Object.hasOwn(pages,info))notFound()
 return info as keyof typeof pages
}
export async function generateMetadata(props:Props){
 const id=await key(props)
 return {title:pages[id]+' | AI Career Wagon',description:copy[id][0][1]}
}
export default async function Info(props:Props){
 const id=await key(props)
 return <><PageHeader/><main className="paper-bg"><div className="wrap paper-grid">
 <aside><b>AI Career Wagon</b><InfoLinks current={id}/></aside>
 <article className="paper"><span className="tag">{id==='about'?'Our approach':id==='contact'?'Learner support':'Student policies'}</span>
 <h1>{pages[id]}</h1>
 {id==='contact'&&<Contact/>}
 {copy[id].map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}
 <div className="paper-actions"><a href={id==='about'?'/#courses':'/purchases'}>{id==='about'?'Explore courses':'Purchase history'} →</a>
 {id!=='contact'&&<a href="/contact">Contact us →</a>}</div>
 </article></div></main><Footer/></>
}
