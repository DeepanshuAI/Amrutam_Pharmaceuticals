import React from 'react';

interface AvatarProps {
  src?: string | null | undefined;
  firstName?: string | undefined;
  lastName?: string | undefined;
  size?: 'sm' | 'md' | 'lg' | 'xl' | undefined;
  className?: string | undefined;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  firstName = '',
  lastName = '',
  size = 'md',
  className = '',
}) => {
  const sizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-16 w-16 text-xl',
    xl: 'h-24 w-24 text-3xl',
  };

  const getInitials = () => {
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return `${first}${last}` || '?';
  };

  if (src) {
    return (
      <img
        className={`rounded-full object-cover border border-slate-200 shadow-sm ${sizes[size]} ${className}`}
        src={src}
        alt={`${firstName} ${lastName}`}
      />
    );
  }

  return (
    <div
      className={`rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white font-bold flex items-center justify-center border border-brand-200 shadow-sm ${sizes[size]} ${className}`}
    >
      {getInitials()}
    </div>
  );
};
