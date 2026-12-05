const steps = ['Your bag', 'Delivery details', 'Confirmation'];

export function CheckoutProgress({ active }: { active: 1 | 2 | 3 }) {
  return (
    <nav className="checkout-progress" aria-label="Checkout progress">
      <ol>
        {steps.map((label, index) => {
          const number = index + 1;
          const isActive = number === active;
          const isComplete = number < active;

          return (
            <li
              className={`checkout-progress-step${isActive ? ' is-active' : ''}${isComplete ? ' is-complete' : ''}`}
              key={label}
              aria-current={isActive ? 'step' : undefined}
            >
              <span className="checkout-progress-number" aria-hidden="true">{isComplete ? '✓' : number}</span>
              <span className="checkout-progress-label">{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
