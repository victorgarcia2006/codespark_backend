/**
 * `toJSON` compartido para schemas de contenido (sin campos sensibles):
 * expone `id` en vez de `_id` y oculta el `__v`.
 */
export const contentToJSON = {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: Record<string, unknown>) => {
    delete ret._id;
    return ret;
  },
};
