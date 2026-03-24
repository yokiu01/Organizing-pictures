import type { Face, Person } from "../../types";

interface FaceBoxProps {
  face: Face;
  person: Person | null;
  imageWidth: number;
  imageHeight: number;
  displayWidth: number;
  displayHeight: number;
  onClick: () => void;
}

export function FaceBox({
  face,
  person,
  imageWidth,
  imageHeight,
  displayWidth,
  displayHeight,
  onClick,
}: FaceBoxProps) {
  const scaleX = displayWidth / imageWidth;
  const scaleY = displayHeight / imageHeight;

  const boxStyle = {
    left: face.x * scaleX,
    top: face.y * scaleY,
    width: face.width * scaleX,
    height: face.height * scaleY,
  };

  return (
    <div
      className={`absolute border-2 cursor-pointer transition-all duration-200 rounded-lg hover:border-3 ${
        person
          ? "border-[var(--ios-green)] hover:border-[var(--ios-green)] shadow-[0_0_10px_var(--ios-green)]"
          : "border-[var(--ios-purple)] hover:border-[var(--ios-purple)] shadow-[0_0_10px_var(--ios-purple)]"
      }`}
      style={boxStyle}
      onClick={onClick}
      title={person ? person.name : "클릭하여 이름 지정"}
    >
      {person && (
        <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 bg-[var(--ios-green)] text-white text-xs px-3 py-1 rounded-full whitespace-nowrap font-medium shadow-lg">
          {person.name}
        </div>
      )}
      {!person && (
        <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 bg-[var(--ios-purple)] text-white text-xs px-3 py-1 rounded-full whitespace-nowrap font-medium shadow-lg">
          ?
        </div>
      )}
    </div>
  );
}
