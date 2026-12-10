import { BrandedSplash } from '@/components/common/branded-splash';

export default function Loading({
  fullScreen = true,
}: { fullScreen?: boolean } = {}) {
  return <BrandedSplash fullScreen={fullScreen} />;
}
