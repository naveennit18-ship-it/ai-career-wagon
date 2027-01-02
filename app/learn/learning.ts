export type Progress={
 course_id:string
 lesson:number
 position_seconds:number
 completed:boolean
 updated_at:string
}

export function summary(rows:Progress[],count:number){
 const recent=[...rows].sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at))[0]
 const done=new Set(rows.filter(r=>r.completed).map(r=>r.lesson))
 const remaining=Array.from({length:count},(_,i)=>i).filter(i=>!done.has(i))
 const next=recent&&!recent.completed?recent.lesson:remaining.find(i=>i>(recent?.lesson??-1))??remaining[0]??0
 return {next,finished:done.size,percent:Math.round(done.size*100/count),recent}
}

export function clock(seconds:number){
 return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}

export const notes:Record<string,string[][]>={
 rag:[
  ['Turn passages into searchable vectors','An embedding is a list of numbers that represents meaning. A search for “return my order” can match a paragraph about refunds even when the wording differs. Split documents at headings so each passage answers a focused question. Keep its source and page number alongside the vector.','Write two versions of one refund question. Pick a paragraph that should match both and one that should stay out of the results.'],
  ['Retrieve the right context','Embed a question with the same model used for your passages. Search for the closest vectors and inspect the top three matches before generating an answer. Filter by the documents the reader has permission to see.','Compare the top result with the top three. Which extra passage adds evidence, and which one adds noise?'],
  ['Check the evidence','A fluent answer can still be wrong. Test retrieval and generation separately. First check whether the right document was found. Then check each claim against its cited passage. Include questions with no answer in the documents.','Create a three-row test sheet with a question, expected source and acceptable answer. Include one case where the assistant should say it cannot find evidence.']
 ],
 ml:[
  ['Prepare an honest dataset','For a weekly demand forecast, use one row per product and week. Check for duplicate keys and distinguish missing observations from zero sales. Split the data by time before fitting transformations so future weeks cannot influence training.','Sketch five weeks of sales with one missing week. Decide what you would check before filling it in.'],
  ['Start with a baseline','Predict next week’s sales using this week’s value. This simple rule gives a benchmark. Train a model using only information available at prediction time, such as recent sales and planned promotions. Keep the most recent weeks aside for testing.','List three useful features. Cross out any that become available only after the forecast date.'],
  ['Measure forecast error','Mean absolute error averages the size of each miss. For sales of 10, 15 and 20 units with forecasts of 12, 14 and 17, the absolute errors are 2, 1 and 3. The average is 2 units. Compare models on identical weeks.','Calculate the error for forecasts of 11, 12 and 22 units. Check whether the average improves and identify the largest miss.']
 ]
}
