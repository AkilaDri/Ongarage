import { Platform, Share } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { billHtml, billText, type BillDocument } from '../marketplace/billDocument';

/**
 * Makes the bill a PDF and hands it to the share sheet (on a phone), or opens the browser's print dialog, where "Save as PDF" makes the file (on the
 * web). When a PDF can't be made it shares the bill as text. Returns how it went, so the screen can tell the user.
 */
export const shareBill = async (doc: BillDocument, onError?: (message: string) => void): Promise<'pdf' | 'print' | 'text'> => {
  const html = billHtml(doc);
  if (Platform.OS === 'web') {
    const w = typeof window !== 'undefined' ? window.open('', '_blank') : null;
    if (!w) return 'text';
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
    return 'print';
  }
  try {
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      // The print folder's file cannot always be shared (Expo Go), so share a copy in the app's own cache, named after the document.
      const copy = new File(Paths.cache, `${doc.number}.pdf`);
      if (copy.exists) copy.delete();
      await new File(uri).copy(copy);
      await Sharing.shareAsync(copy.uri, { mimeType: 'application/pdf', dialogTitle: `${doc.heading ?? 'බිල්පත'} ${doc.number}`, UTI: 'com.adobe.pdf' });
      return 'pdf';
    }
  } catch (e) {
    // fall through to the text bill
    onError?.(e instanceof Error ? e.message : String(e));
  }
  await Share.share({ title: `${doc.heading ?? 'බිල්පත'} ${doc.number}`, message: billText(doc) });
  return 'text';
};

/**
 * Opens the phone's own print screen over the app, with the PDF shown as pages: the owner can print it or save it as a PDF. Nothing is shared as
 * text. On the web it is the browser's print dialog, as for shareBill. `onError` gets the reason when the print screen cannot open.
 */
export const printBill = async (doc: BillDocument, onError?: (message: string) => void) => {
  if (Platform.OS === 'web') {
    await shareBill(doc);
    return;
  }
  try {
    await Print.printAsync({ html: billHtml(doc) });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    // Closing the print screen without printing is reported as an error on iOS.
    if (!/did not complete|cancel/i.test(message)) onError?.(message);
  }
};
