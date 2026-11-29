import Logo from "public/logo";
import { TbLaurelWreath } from "react-icons/tb";
import { DitherBackground } from "./dither-background";
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "./dimensions";

const MARK_INSET = 54;

export function HallOfFameCard({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div style={{
      position: "relative",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      backgroundColor: "#ffffff",
      color: "#101010",
    }}>
      <DitherBackground />
      <div style={{ position: "relative", display: "flex", marginTop: MARK_INSET }}>
        <TbLaurelWreath size={104} strokeWidth={1.3} />
      </div>
      <div style={{
        position: "relative",
        display: "flex",
        justifyContent: "center",
        width: 1000,
        textAlign: "center",
        marginTop: 44,
        fontFamily: "Crimson Text, serif",
        fontStyle: "italic",
        fontSize: title.length > 20 ? 84 : 138,
        lineHeight: 1,
        letterSpacing: -2,
      }}>
        {title}
      </div>
      <div style={{
        position: "relative",
        display: "flex",
        justifyContent: "center",
        maxWidth: 760,
        marginTop: 36,
        color: "#383838",
        fontFamily: "Archivo, sans-serif",
        fontStyle: "normal",
        fontSize: 24,
        lineHeight: 1.4,
        textAlign: "center",
      }}>
        {subtitle}
      </div>
      <div style={{
        position: "absolute",
        bottom: MARK_INSET,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 9,
        fontFamily: "Archivo, sans-serif",
        fontWeight: 700,
        fontSize: 24,
        letterSpacing: -0.5,
      }}>
        <Logo width={20} height={20} style={{ fill: "#101010" }} />
        <span>Sharply</span>
      </div>
    </div>
  );
}
