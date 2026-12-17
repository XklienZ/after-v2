export const isDesktop = () => {
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const wideEnough = window.innerWidth >= 1024;
  const mobileUA =
    /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent) ||
    navigator.userAgentData?.mobile === true;
  const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;

  return finePointer && wideEnough && !mobileUA && !iPadOS;
};