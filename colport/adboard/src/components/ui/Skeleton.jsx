import "./Skeleton.css";

export default function Skeleton({ variant = "rect", className = "", style }) {
  return (
    <div
      className={`skeleton ${variant} ${className}`.trim()}
      style={style}
      aria-hidden="true"
    />
  );
}
