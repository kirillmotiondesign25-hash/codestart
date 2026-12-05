window.CSQuiz = (() => {
  const {el}=CS;
  function quiz(host,questions,step){
    const form=el('form','quiz'),groups=[];
    questions.forEach((q,i)=>{
      const f=el('fieldset'),mode=q.correct.length>1?'Выбери все подходящие варианты.':'Выбери один вариант.';
      const legend=el('legend','',''+(i+1)+'. '+q.prompt),feedback=el('p','feedback');feedback.setAttribute('role','status');
      f.append(legend,el('p','muted',mode));
      const inputs=q.choices.map((option,j)=>{
        const input=el('input');input.type=q.correct.length>1?'checkbox':'radio';input.name='q'+i;input.value=j;
        const label=el('label','quiz-option');label.append(input,el('span','',option));f.append(label);return input;
      });
      f.append(feedback);groups.push({q,inputs,feedback});form.append(f);
    });
    const submit=el('button','button','Проверить ответы');submit.type='submit';form.append(submit);
    form.addEventListener('submit',e=>{
      e.preventDefault();let correct=0,empty=0;
      for(const {q,inputs,feedback} of groups){
        const chosen=inputs.flatMap((input,index)=>input.checked?[index]:[]);
        if(!chosen.length){feedback.textContent='Выбери ответ.';feedback.className='feedback fail';empty++;continue;}
        const ok=chosen.length===q.correct.length&&q.correct.every(c=>chosen.includes(c));if(ok)correct++;
        feedback.textContent=(ok?'Верно. ':'Проверь ответ. ')+q.why;feedback.className='feedback '+(ok?'pass':'fail');
      }
      if(!empty){CSStore.score(step,Math.round(100*correct/groups.length));if(correct===groups.length)CS.toast('Шаг завершён');}
    });
    host.append(form);
  }
  return {mount:quiz};
})();
