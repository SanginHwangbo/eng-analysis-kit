import { useMediaQuery } from "usehooks-ts";

/** 모바일 판단 기준 폭(px). 이보다 작으면 모바일로 봅니다. */
const MOBILE_BREAKPOINT = 768;

/**
 * 현재 화면이 모바일 폭인지 반환합니다. (usehooks-ts의 useMediaQuery 사용)
 * @returns 모바일 폭이면 true
 */
export function useIsMobile(): boolean {
  return useMediaQuery(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
}
