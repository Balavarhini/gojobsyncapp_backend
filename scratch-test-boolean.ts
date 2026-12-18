import { PrismaClient } from '@prisma/client';

const fields = ['name', 'email', 'headline', 'skills', 'currentRole', 'preferredRoles'];

function buildConditions(search: string) {
  const andConditions: any[] = [];
  
  if (search.includes(' OR ') || search.includes(' AND ') || search.includes(' NOT ')) {
       const orParts = search.split(/\s+OR\s+/i);
       const orConditions = orParts.map(part => {
           const andParts = part.split(/\s+AND\s+/i);
           const andConditionsList = andParts.map(term => {
               const isNot = term.trim().toUpperCase().startsWith('NOT ');
               const actualTerm = isNot ? term.trim().substring(4).trim() : term.trim();
               const cleanTerm = actualTerm.replace(/^"|"$/g, '');
               
               const fieldConditions = fields.map(f => ({
                   [f]: { contains: cleanTerm, mode: 'insensitive' }
               }));
               
               if (isNot) {
                   return { NOT: { OR: fieldConditions } };
               } else {
                   return { OR: fieldConditions };
               }
           });
           
           return andConditionsList.length > 1 ? { AND: andConditionsList } : andConditionsList[0];
       });
       
       andConditions.push({ OR: orConditions });
  } else {
    andConditions.push({
      OR: fields.map(f => ({ [f]: { contains: search, mode: 'insensitive' } }))
    });
  }
  
  return andConditions;
}

console.log("Query: 'java AND react'");
console.log(JSON.stringify(buildConditions('java AND react'), null, 2));

console.log("\nQuery: 'frontend OR backend'");
console.log(JSON.stringify(buildConditions('frontend OR backend'), null, 2));

console.log("\nQuery: 'python AND NOT django'");
console.log(JSON.stringify(buildConditions('python AND NOT django'), null, 2));
