export default function BrandLogo({ className = "h-8 w-8" }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" className="fill-brand-600" />
      <path
        d="M18 7C18 7 10 15.8 10 21.2C10 25.5 13.58 29 18 29C22.42 29 26 25.5 26 21.2C26 15.8 18 7 18 7Z"
        stroke="white"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 21.5H15.5L17 18.5L19 24L20.5 21.5H23.5"
        stroke="white"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
