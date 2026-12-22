export const validateAddress = (address) => {
  if (!address || typeof address !== 'object') return null
  const requiredFields = ['fullName', 'addressLine1', 'city', 'state', 'zip', 'phone']
  for (const field of requiredFields) {
    if (typeof address[field] !== 'string' || !address[field].trim()) return null
  }
  return {
    fullName: address.fullName.trim().slice(0, 120),
    addressLine1: address.addressLine1.trim().slice(0, 200),
    addressLine2: typeof address.addressLine2 === 'string' ? address.addressLine2.trim().slice(0, 200) : '',
    city: address.city.trim().slice(0, 80),
    state: address.state.trim().slice(0, 80),
    zip: address.zip.trim().slice(0, 20),
    phone: address.phone.trim().slice(0, 25)
  }
}
