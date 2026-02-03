export async function getLogoImagePath(): Promise<string | null> {
  try {
    const response = await fetch(`/api/configuration/image-logo-main`);
    if (!response.ok) return null;
    
    const data = await response.json();
    console.log('Logo data:', data);
    return data.imagePath || null;
  } catch (error) {
    console.error('Error fetching logo:', error);
    return null;
  }
}

export async function getSidebarImagePath(): Promise<string | null> {
  try {
    const response = await fetch(`/api/configuration/image-sidebar`);
    if (!response.ok) return null;
    
    const data = await response.json();
    return data.imagePath || null;
  } catch (error) {
    console.error('Error fetching sidebar image:', error);
    return null;
  }
}



import { prisma } from '@/lib/prisma';
import { deserializeValue } from '@/lib/configuration-utils';

export async function getServerImagePath(key: string): Promise<string | null> {
  try {
    const config = await prisma.configuration.findUnique({
      where: { key },
    });
    
    if (!config?.value) return null;
    
    return deserializeValue(config.value, config.type) as string;
  } catch (error) {
    console.error('Error getting image path:', error);
    return null;
  }
}
