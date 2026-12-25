import React, { FC, useLayoutEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/types';

const OperationGuard: FC = () => {
  const operation = useSelector((state: RootState) => state.operation);

  useLayoutEffect(() => {
    if (!operation) return;
    const active = document.activeElement as HTMLElement;
    if (active && active.blur) active.blur();

    const block = (event: Event) => {
      if (event.cancelable) event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === 'focusin') (event.target as HTMLElement).blur();
    };
    const events = [
      'pointerdown',
      'pointerup',
      'click',
      'dblclick',
      'contextmenu',
      'mousedown',
      'mouseup',
      'touchstart',
      'touchend',
      'keydown',
      'keypress',
      'keyup',
      'beforeinput',
      'input',
      'paste',
      'cut',
      'drop',
      'submit',
      'focusin'
    ];
    events.forEach(name => window.addEventListener(name, block, true));
    return () =>
      events.forEach(name => window.removeEventListener(name, block, true));
  }, [operation]);

  return operation ? (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        width: 1,
        height: 1,
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)'
      }}
    >
      {
        {
          build: 'Построение онтологии',
          query: 'Выполнение запроса',
          publish: 'Публикация онтологии',
          save: 'Сохранение черновика'
        }[operation]
      }
    </div>
  ) : null;
};

export default OperationGuard;
