import FlyingButton from 'react-flying-item';

export default function AddToCartButton({
  hasSizesOrExtras, onClick, basePrice, image
}) {
  if (!hasSizesOrExtras) {
    return (
      <div className="flying-button-parent w-full">
        <FlyingButton
          targetTop={'5%'}
          targetLeft={'95%'}
          src={image}>
          <div onClick={onClick} className="w-full h-full flex items-center justify-center gap-2 text-sm font-medium cursor-pointer">
            <span>Añadir al carrito</span>
          </div>
        </FlyingButton>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-primary-600 hover:bg-primary-700 text-white rounded-lg px-4 py-2.5 text-sm font-medium transition-colors duration-150 w-full flex justify-center items-center gap-2"
    >
      <span>Elegir opciones</span>
      <span className="text-primary-100 font-mono text-xs tabular-nums">Bs {basePrice}</span>
    </button>
  );
}
