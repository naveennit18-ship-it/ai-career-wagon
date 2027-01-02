export const projects:Record<string,{slug:string,skills:string[],before:string,question:string,choices:string[],answer:number,why:string}>={
 rag:{slug:'chat-with-your-documents',
 skills:['Represent a passage as an embedding for search.','Retrieve passages relevant to a question.','Check a generated answer against the source it cites.'],
 before:'You’ll be most comfortable if you can write Python functions and work with an API.',
 question:'A handbook says “Receipts are due within 14 days of travel.” A chatbot answers “You have two weeks from booking.” Is the answer supported?',
 choices:['Yes, two weeks is 14 days.','No, the starting date changed.'],answer:1,
 why:'The length matches, but travel and booking can happen on different dates. Checking the cited passage catches the mistake.'},
 ml:{slug:'machine-learning-essentials',
 skills:['Prepare sales records for a weekly forecast.','Train a model and compare it with a simple baseline.','Measure prediction errors on data the model hasn’t seen.'],
 before:'Some experience with Python and working with tables will help. You should be comfortable calculating an average.',
 question:'A store sold 40 units last week and 46 this week. Your baseline predicted 40 for this week. What was its absolute error?',
 choices:['6 units','46 units','86 units'],answer:0,
 why:'Absolute error is the distance between the prediction and the actual result. The difference between 46 and 40 is 6 units.'}
}
export const coursePath=(id:string)=>'/courses/'+(Object.hasOwn(projects,id)?projects[id].slug:encodeURIComponent(id))
export const priceLabel=(p:string)=>Number(p.replaceAll(',','')).toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0})
