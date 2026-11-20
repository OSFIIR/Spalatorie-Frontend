/**
 * @fileoverview Iconița unei mașini (mașină de spălat sau uscător), din biblioteca react-icons.
 * Iconițele folosesc culoarea textului din jur (`currentColor`), deci se adaptează temei.
 */
import { BiSolidWasher, BiSolidDryer, BiHelpCircle } from 'react-icons/bi';

/**
 * @param {object} props
 * @param {'washer' | 'dryer' | string} props.type Orice altă valoare afișează o iconiță generică.
 * @param {number} [props.size] Mărimea în pixeli.
 * @param {string} [props.className]
 * @param {import('react').CSSProperties} [props.style]
 */
const MachineIcon = ({ type, size = 24, className = '', style }) => {
  const commonProps = {
    size,
    className,
    style,
    'aria-hidden': true,
    focusable: 'false',
  };

  if (type === 'washer') {
    return <BiSolidWasher {...commonProps} />;
  }

  if (type === 'dryer') {
    return <BiSolidDryer {...commonProps} />;
  }

  return <BiHelpCircle {...commonProps} />;
};

export default MachineIcon;
