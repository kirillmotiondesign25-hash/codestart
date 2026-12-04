/* Тесты проверяются локально. Лучший результат не уменьшается при повторной попытке. */
window.CSQuiz = {
  render(container, questions, key, onPass) {
    const {el, button} = CS;
    const form = el('form', 'quiz');
    const indicator = CS.progress(0, 'Ответов: 0 из ' + questions.length);
    form.append(indicator);
    questions.forEach((q, i) => {
      const field = el('fieldset'); field.append(el('legend', '', (i + 1) + '. ' + q.question));
      q.options.forEach((option, j) => {
        const label = el('label', 'answer'); const input = el('input'); input.type = 'radio'; input.name = 'question-' + i; input.value = String(j); input.required = true;
        label.append(input, el('span', '', option)); field.append(label);
      }); form.append(field);
    });
    form.addEventListener('change', () => {
      const count = form.querySelectorAll('input:checked').length;
      indicator.replaceChildren(...CS.progress(Math.round(count / questions.length * 100), 'Ответов: ' + count + ' из ' + questions.length).childNodes);
    });
    const submit = el('button', 'button', 'Проверить ответы'); submit.type = 'submit'; form.append(submit);
    const result = el('div'); result.setAttribute('aria-live', 'polite'); form.append(result);
    form.addEventListener('submit', event => {
      event.preventDefault(); if (!form.reportValidity()) return;
      let correct = 0; result.replaceChildren();
      questions.forEach((q, i) => {
        const value = Number(form.querySelector('input[name="question-' + i + '"]:checked').value);
        const ok = value === q.answer; if (ok) correct++;
        const feedback = el('div', 'feedback'); feedback.append(el('strong', ok ? 'success-text' : '', (ok ? 'Верно. ' : 'Стоит повторить. ') + q.question), el('p', '', 'Правильный ответ: ' + q.options[q.answer]), el('p', '', q.explanation)); result.append(feedback);
      });
      const score = Math.round(correct / questions.length * 100); CSStore.score(key, score);
      result.prepend(el('p', 'quiz-result', 'Результат: ' + correct + ' из ' + questions.length + ' · ' + score + '%'));
      if (onPass && score === 100) onPass();
      submit.disabled = true; form.querySelectorAll('input').forEach(n => n.disabled = true);
      result.append(button('Пройти ещё раз', () => { container.replaceChildren(); CSQuiz.render(container, questions, key, onPass); container.querySelector('input').focus(); }, 'button secondary'));
    });
    container.append(form);
  }
};
