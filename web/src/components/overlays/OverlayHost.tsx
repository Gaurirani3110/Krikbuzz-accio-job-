'use client';

import PushPrompt from './PushPrompt';
import ResetSnackbar from './ResetSnackbar';

export default function OverlayHost() {
  return (
    <>
      <PushPrompt />
      <ResetSnackbar />
    </>
  );
}
