import Address from '../models/Address.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });

  res.json({ success: true, addresses });
});

export const addAddress = asyncHandler(async (req, res) => {
  const existingAddress = await Address.exists({ user: req.user._id });
  const isDefault = req.body.isDefault === true || !existingAddress;

  if (isDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    ...req.body,
    user: req.user._id,
    isDefault,
  });

  res.status(201).json({
    success: true,
    message: 'Address added',
    address,
  });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!address) throw new ApiError(404, 'Address not found');

  if (req.body.isDefault === true) {
    await Address.updateMany(
      { user: req.user._id, _id: { $ne: address._id } },
      { $set: { isDefault: false } },
    );
  }

  const fields = [
    'label',
    'fullName',
    'company',
    'phone',
    'line1',
    'line2',
    'landmark',
    'city',
    'state',
    'pincode',
    'isDefault',
  ];

  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      address[field] = req.body[field];
    }
  }

  await address.save();

  // Keep one default address whenever the user already has saved addresses.
  if (!address.isDefault) {
    const hasDefault = await Address.exists({ user: req.user._id, isDefault: true });
    if (!hasDefault) {
      address.isDefault = true;
      await address.save();
    }
  }

  res.json({
    success: true,
    message: 'Address updated',
    address,
  });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!address) throw new ApiError(404, 'Address not found');

  const wasDefault = address.isDefault;
  await address.deleteOne();

  if (wasDefault) {
    const nextDefault = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });

    if (nextDefault) {
      nextDefault.isDefault = true;
      await nextDefault.save();
    }
  }

  res.json({ success: true, message: 'Address deleted' });
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!address) throw new ApiError(404, 'Address not found');

  await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });

  address.isDefault = true;
  await address.save();

  res.json({
    success: true,
    message: 'Default address updated',
    address,
  });
});
